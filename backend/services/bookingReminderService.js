import cron from 'node-cron';
import { pool } from '../db.js';
import { sendBookingReminderEmail, sendBookingConfirmationEmail } from './emailService.js';

class BookingReminderService {
  constructor() {
    this.isRunning = false;
    this.reminderSent = new Set(); // Track sent reminders to avoid duplicates
  }

  // Start the reminder service
  start() {
    if (this.isRunning) {
      console.log('⚠️ Booking reminder service is already running');
      return;
    }

    console.log('🚀 Starting booking reminder service...');
    this.isRunning = true;

    // Check for bookings every minute
    cron.schedule('* * * * *', () => {
      this.checkUpcomingBookings();
    });

    // Clean up old reminder tracking every hour
    cron.schedule('0 * * * *', () => {
      this.cleanupReminderTracking();
    });

    console.log('✅ Booking reminder service started successfully');
  }

  // Stop the reminder service
  stop() {
    if (!this.isRunning) {
      console.log('⚠️ Booking reminder service is not running');
      return;
    }

    console.log('🛑 Stopping booking reminder service...');
    this.isRunning = false;
    cron.destroy();
    console.log('✅ Booking reminder service stopped');
  }

  // Check for upcoming bookings and send reminders
  async checkUpcomingBookings() {
    try {
      const now = new Date();
      const currentTime = now.toTimeString().slice(0, 5); // HH:MM format
      const currentDate = now.toISOString().split('T')[0]; // YYYY-MM-DD format

      // Find bookings that are happening now (within the current minute)
      const [bookings] = await pool.query(
        `SELECT * FROM bookings 
         WHERE booking_date = ? 
         AND booking_time = ? 
         AND status IN ('pending', 'confirmed')
         AND email IS NOT NULL
         AND email != ''`,
        [currentDate, currentTime]
      );

      if (bookings.length > 0) {
        console.log(`📧 Found ${bookings.length} booking(s) happening now, sending reminders...`);
        
        for (const booking of bookings) {
          await this.sendReminderForBooking(booking);
        }
      }

      // Also check for bookings happening in the next hour (for advance reminders)
      const oneHourFromNow = new Date(now.getTime() + 60 * 60 * 1000);
      const oneHourTime = oneHourFromNow.toTimeString().slice(0, 5);
      const oneHourDate = oneHourFromNow.toISOString().split('T')[0];

      const [upcomingBookings] = await pool.query(
        `SELECT * FROM bookings 
         WHERE booking_date = ? 
         AND booking_time = ? 
         AND status IN ('pending', 'confirmed')
         AND email IS NOT NULL
         AND email != ''
         AND id NOT IN (
           SELECT DISTINCT booking_id FROM booking_reminders 
           WHERE reminder_type = 'advance' 
           AND reminder_date = ?
         )`,
        [oneHourDate, oneHourTime, oneHourDate]
      );

      if (upcomingBookings.length > 0) {
        console.log(`📧 Found ${upcomingBookings.length} booking(s) in 1 hour, sending advance reminders...`);
        
        for (const booking of upcomingBookings) {
          await this.sendAdvanceReminderForBooking(booking);
        }
      }

    } catch (error) {
      console.error('❌ Error checking upcoming bookings:', error);
    }
  }

  // Send reminder for a specific booking
  async sendReminderForBooking(booking) {
    try {
      const reminderKey = `reminder_${booking.id}_${booking.booking_date}_${booking.booking_time}`;
      
      // Check if we already sent a reminder for this booking
      if (this.reminderSent.has(reminderKey)) {
        return;
      }

      console.log(`📧 Sending reminder email for booking ID: ${booking.id}`);
      
      const result = await sendBookingReminderEmail(booking);
      
      if (result.success) {
        console.log(`✅ Reminder email sent successfully for booking ID: ${booking.id}`);
        this.reminderSent.add(reminderKey);
        
        // Record the reminder in database
        await this.recordReminderSent(booking.id, 'immediate', booking.booking_date);
      } else {
        console.error(`❌ Failed to send reminder email for booking ID: ${booking.id}:`, result.error);
      }
    } catch (error) {
      console.error(`❌ Error sending reminder for booking ID: ${booking.id}:`, error);
    }
  }

  // Send advance reminder for a specific booking (1 hour before)
  async sendAdvanceReminderForBooking(booking) {
    try {
      const reminderKey = `advance_${booking.id}_${booking.booking_date}_${booking.booking_time}`;
      
      // Check if we already sent an advance reminder for this booking
      if (this.reminderSent.has(reminderKey)) {
        return;
      }

      console.log(`📧 Sending advance reminder email for booking ID: ${booking.id}`);
      
      const result = await sendBookingReminderEmail(booking);
      
      if (result.success) {
        console.log(`✅ Advance reminder email sent successfully for booking ID: ${booking.id}`);
        this.reminderSent.add(reminderKey);
        
        // Record the reminder in database
        await this.recordReminderSent(booking.id, 'advance', booking.booking_date);
      } else {
        console.error(`❌ Failed to send advance reminder email for booking ID: ${booking.id}:`, result.error);
      }
    } catch (error) {
      console.error(`❌ Error sending advance reminder for booking ID: ${booking.id}:`, error);
    }
  }

  // Record that a reminder was sent
  async recordReminderSent(bookingId, reminderType, reminderDate) {
    try {
      await pool.query(
        `INSERT INTO booking_reminders (booking_id, reminder_type, reminder_date, sent_at) 
         VALUES (?, ?, ?, NOW())
         ON DUPLICATE KEY UPDATE sent_at = NOW()`,
        [bookingId, reminderType, reminderDate]
      );
    } catch (error) {
      console.error('❌ Error recording reminder:', error);
    }
  }

  // Clean up old reminder tracking to prevent memory leaks
  cleanupReminderTracking() {
    const oneDayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);
    const cutoffDate = oneDayAgo.toISOString().split('T')[0];
    
    // Remove old reminder keys
    for (const key of this.reminderSent) {
      if (key.includes(cutoffDate)) {
        this.reminderSent.delete(key);
      }
    }
    
    console.log(`🧹 Cleaned up old reminder tracking. Current tracking size: ${this.reminderSent.size}`);
  }

  // Send confirmation email for a new booking
  async sendConfirmationForNewBooking(booking) {
    try {
      console.log(`📧 Sending confirmation email for new booking ID: ${booking.id}`);
      
      const result = await sendBookingConfirmationEmail(booking);
      
      if (result.success) {
        console.log(`✅ Confirmation email sent successfully for booking ID: ${booking.id}`);
        return { success: true };
      } else {
        console.error(`❌ Failed to send confirmation email for booking ID: ${booking.id}:`, result.error);
        return { success: false, error: result.error };
      }
    } catch (error) {
      console.error(`❌ Error sending confirmation for booking ID: ${booking.id}:`, error);
      return { success: false, error: error.message };
    }
  }

  // Get service status
  getStatus() {
    return {
      isRunning: this.isRunning,
      trackingSize: this.reminderSent.size,
      lastCheck: new Date().toISOString()
    };
  }
}

// Create singleton instance
const bookingReminderService = new BookingReminderService();

export default bookingReminderService;

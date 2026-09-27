import { pool } from '../index.js';
import bookingReminderService from '../services/bookingReminderService.js';
import { sendAdminBookingNotificationEmail, sendBookingStatusChangeEmail } from '../services/emailService.js';
import {
  notifyBookingStatus,
  notifyUser,
  resolveUserIdByEmail,
} from '../services/notificationService.js';

export async function createBooking(req, res) {
  try {
    const {
      service,
      number_of_people,
      booking_date,
      booking_time,
      first_name,
      last_name,
      phone,
      email,
      session,
      notes,
      status
    } = req.body;

    // Validation
    if (!service || !number_of_people || !booking_date || !booking_time || !first_name || !last_name || !email) {
      return res.status(400).json({ 
        error: 'Service, number of people, booking date, booking time, first name, last name, and email are required fields.' 
      });
    }

    // Validate number of people
    if (number_of_people <= 0) {
      return res.status(400).json({ 
        error: 'Number of people must be greater than 0.' 
      });
    }

    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return res.status(400).json({ 
        error: 'Please provide a valid email address.' 
      });
    }

    // Validate date format and ensure it's not in the past
    const bookingDate = new Date(booking_date);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    if (isNaN(bookingDate.getTime())) {
      return res.status(400).json({ 
        error: 'Please provide a valid booking date.' 
      });
    }
    
    if (bookingDate < today) {
      return res.status(400).json({ 
        error: 'Booking date cannot be in the past.' 
      });
    }

    // Validate time format
    const timeRegex = /^([01]?[0-9]|2[0-3]):[0-5][0-9]$/;
    if (!timeRegex.test(booking_time)) {
      return res.status(400).json({ 
        error: 'Please provide a valid booking time in HH:MM format.' 
      });
    }

    // Check for booking conflicts (same date and time)
    const [conflictingBookings] = await pool.query(
      'SELECT id FROM bookings WHERE booking_date = ? AND booking_time = ? AND status != "cancelled"',
      [booking_date, booking_time]
    );

    if (conflictingBookings.length > 0) {
      return res.status(409).json({ 
        error: 'This time slot is already booked. Please choose a different date or time.' 
      });
    }

    // Determine booking status (default to 'pending' if not provided)
    const bookingStatus = status || 'pending';
    
    // Validate service type for PaintGuze and GuzeDance
    // Service field may contain format like "PaintGuze - Group session" or "GuzeDance - Modern dance"
    // This allows proper categorization while maintaining flexibility

    // Create new booking
    const [result] = await pool.query(
      `INSERT INTO bookings (service, number_of_people, booking_date, booking_time, first_name, last_name, phone, email, session, notes, status) 
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [service, number_of_people, booking_date, booking_time, first_name, last_name, phone || null, email, session || null, notes || null, bookingStatus]
    );

    // Get the created booking
    const [newBooking] = await pool.query(
      'SELECT * FROM bookings WHERE id = ?',
      [result.insertId]
    );

    // Send confirmation email to customer asynchronously (don't wait for it)
    bookingReminderService.sendConfirmationForNewBooking(newBooking[0])
      .then(result => {
        if (result.success) {
          console.log(`✅ Confirmation email sent to customer for booking ID: ${newBooking[0].id}`);
        } else {
          console.error(`❌ Failed to send confirmation email to customer for booking ID: ${newBooking[0].id}:`, result.error);
        }
      })
      .catch(error => {
        console.error(`❌ Error sending confirmation email to customer for booking ID: ${newBooking[0].id}:`, error);
      });

    // Send admin notification email asynchronously (don't wait for it)
    sendAdminBookingNotificationEmail(newBooking[0])
      .then(result => {
        if (result.success) {
          console.log(`✅ Admin notification email sent for booking ID: ${newBooking[0].id}`);
        } else {
          console.error(`❌ Failed to send admin notification email for booking ID: ${newBooking[0].id}:`, result.error);
        }
      })
      .catch(error => {
        console.error(`❌ Error sending admin notification email for booking ID: ${newBooking[0].id}:`, error);
      });

    (async () => {
      const uid = await resolveUserIdByEmail(newBooking[0]?.email);
      if (!uid) return;
      await notifyUser({
        userId: uid,
        type: 'booking_placed',
        title: 'Booking confirmed',
        body: `Your ${newBooking[0].service || 'booking'} on ${newBooking[0].booking_date} at ${newBooking[0].booking_time} was received.`,
        entityType: 'booking',
        entityId: newBooking[0].id,
        data: { screen: 'Book', bookingId: newBooking[0].id },
      });
    })().catch(() => {});

    res.status(201).json({
      message: 'Booking created successfully',
      booking: newBooking[0]
    });

  } catch (err) {
    console.error('Error creating booking:', err);
    res.status(500).json({ error: 'Failed to create booking.' });
  }
}

export async function getBookings(req, res) {
  try {
    const [rows] = await pool.query(
      'SELECT * FROM bookings ORDER BY booking_date ASC, booking_time ASC'
    );
    
    res.json({
      message: 'Bookings retrieved successfully',
      count: rows.length,
      bookings: rows
    });
  } catch (err) {
    console.error('Error fetching bookings:', err);
    res.status(500).json({ error: 'Failed to fetch bookings.' });
  }
}

export async function getBookingById(req, res) {
  try {
    const { id } = req.params;
    
    const [rows] = await pool.query(
      'SELECT * FROM bookings WHERE id = ?',
      [id]
    );
    
    if (rows.length === 0) {
      return res.status(404).json({ error: 'Booking not found.' });
    }
    
    res.json({
      message: 'Booking retrieved successfully',
      booking: rows[0]
    });
  } catch (err) {
    console.error('Error fetching booking by ID:', err);
    res.status(500).json({ error: 'Failed to fetch booking.' });
  }
}

export async function updateBooking(req, res) {
  try {
    const { id } = req.params;
    const {
      service,
      number_of_people,
      booking_date,
      booking_time,
      first_name,
      last_name,
      phone,
      email,
      status,
      session,
      notes
    } = req.body;

    // Check if booking exists
    const [existingBooking] = await pool.query(
      'SELECT * FROM bookings WHERE id = ?',
      [id]
    );

    if (existingBooking.length === 0) {
      return res.status(404).json({ error: 'Booking not found.' });
    }

    // Validation for required fields if updating
    if (service && !service.trim()) {
      return res.status(400).json({ error: 'Service cannot be empty.' });
    }

    if (number_of_people && number_of_people <= 0) {
      return res.status(400).json({ 
        error: 'Number of people must be greater than 0.' 
      });
    }

    if (email) {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(email)) {
        return res.status(400).json({ 
          error: 'Please provide a valid email address.' 
        });
      }
    }

    if (booking_date) {
      const bookingDate = new Date(booking_date);
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      
      if (isNaN(bookingDate.getTime())) {
        return res.status(400).json({ 
          error: 'Please provide a valid booking date.' 
        });
      }
      
      if (bookingDate < today) {
        return res.status(400).json({ 
          error: 'Booking date cannot be in the past.' 
        });
      }
    }

    if (booking_time) {
      const timeRegex = /^([01]?[0-9]|2[0-3]):[0-5][0-9]$/;
      if (!timeRegex.test(booking_time)) {
        return res.status(400).json({ 
          error: 'Please provide a valid booking time in HH:MM format.' 
        });
      }
    }

    // Check for booking conflicts if date/time is being updated
    if (booking_date || booking_time) {
      const checkDate = booking_date || existingBooking[0].booking_date;
      const checkTime = booking_time || existingBooking[0].booking_time;
      
      const [conflictingBookings] = await pool.query(
        'SELECT id FROM bookings WHERE booking_date = ? AND booking_time = ? AND status != "cancelled" AND id != ?',
        [checkDate, checkTime, id]
      );

      if (conflictingBookings.length > 0) {
        return res.status(409).json({ 
          error: 'This time slot is already booked. Please choose a different date or time.' 
        });
      }
    }

    // Build update query dynamically
    let fields = [];
    let values = [];
    
    if (service) { fields.push('service = ?'); values.push(service); }
    if (number_of_people) { fields.push('number_of_people = ?'); values.push(number_of_people); }
    if (booking_date) { fields.push('booking_date = ?'); values.push(booking_date); }
    if (booking_time) { fields.push('booking_time = ?'); values.push(booking_time); }
    if (first_name) { fields.push('first_name = ?'); values.push(first_name); }
    if (last_name) { fields.push('last_name = ?'); values.push(last_name); }
    if (phone !== undefined) { fields.push('phone = ?'); values.push(phone); }
    if (email) { fields.push('email = ?'); values.push(email); }
    if (status) { fields.push('status = ?'); values.push(status); }
    if (session !== undefined) { fields.push('session = ?'); values.push(session); }
    if (notes !== undefined) { fields.push('notes = ?'); values.push(notes); }

    if (fields.length === 0) {
      return res.status(400).json({ error: 'No fields to update.' });
    }

    values.push(id);
    const [result] = await pool.query(
      `UPDATE bookings SET ${fields.join(', ')} WHERE id = ?`,
      values
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'Booking not found.' });
    }

    // Get the updated booking
    const [updatedBooking] = await pool.query(
      'SELECT * FROM bookings WHERE id = ?',
      [id]
    );

    // Check if status was changed and send email notification
    if (status && status !== existingBooking[0].status) {
      const oldStatus = existingBooking[0].status || 'pending';
      const newStatus = status;
      
      // Send status change email asynchronously (don't wait for it)
      sendBookingStatusChangeEmail(updatedBooking[0], oldStatus, newStatus)
        .then(result => {
          if (result.success) {
            console.log(`✅ Status change email sent for booking ID: ${id} (${oldStatus} → ${newStatus})`);
          } else {
            console.error(`❌ Failed to send status change email for booking ID: ${id}:`, result.error);
          }
        })
        .catch(error => {
          console.error(`❌ Error sending status change email for booking ID: ${id}:`, error);
        });

      (async () => {
        const b = updatedBooking[0];
        const uid = b.user_id || (await resolveUserIdByEmail(b.email));
        if (uid) await notifyBookingStatus(uid, b, oldStatus, newStatus);
      })().catch(() => {});
    }

    res.json({
      message: 'Booking updated successfully',
      booking: updatedBooking[0]
    });

  } catch (err) {
    console.error('Error updating booking:', err);
    res.status(500).json({ error: 'Failed to update booking.' });
  }
}

export async function deleteBooking(req, res) {
  try {
    const { id } = req.params;
    
    // Check if booking exists
    const [existingBooking] = await pool.query(
      'SELECT * FROM bookings WHERE id = ?',
      [id]
    );

    if (existingBooking.length === 0) {
      return res.status(404).json({ error: 'Booking not found.' });
    }

    // Delete booking
    const [result] = await pool.query(
      'DELETE FROM bookings WHERE id = ?',
      [id]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'Booking not found.' });
    }

    res.json({
      message: 'Booking deleted successfully',
      deletedBooking: existingBooking[0]
    });

  } catch (err) {
    console.error('Error deleting booking:', err);
    res.status(500).json({ error: 'Failed to delete booking.' });
  }
}

// Search bookings by various criteria
export async function searchBookings(req, res) {
  try {
    const { q, service, date, status } = req.query;
    
    let query = 'SELECT * FROM bookings WHERE 1=1';
    let values = [];

    if (q) {
      query += ' AND (first_name LIKE ? OR last_name LIKE ? OR email LIKE ? OR phone LIKE ? OR notes LIKE ?)';
      const searchTerm = `%${q}%`;
      values.push(searchTerm, searchTerm, searchTerm, searchTerm, searchTerm);
    }

    if (service) {
      query += ' AND service LIKE ?';
      values.push(`%${service}%`);
    }

    if (date) {
      query += ' AND booking_date = ?';
      values.push(date);
    }

    if (status) {
      query += ' AND status = ?';
      values.push(status);
    }

    query += ' ORDER BY booking_date ASC, booking_time ASC';

    const [rows] = await pool.query(query, values);

    res.json({
      message: 'Search completed successfully',
      filters: { q, service, date, status },
      count: rows.length,
      bookings: rows
    });

  } catch (err) {
    console.error('Error searching bookings:', err);
    res.status(500).json({ error: 'Failed to search bookings.' });
  }
}

// Get bookings by date range
export async function getBookingsByDateRange(req, res) {
  try {
    const { start_date, end_date } = req.query;
    
    if (!start_date || !end_date) {
      return res.status(400).json({ error: 'Both start_date and end_date are required.' });
    }

    const [rows] = await pool.query(
      'SELECT * FROM bookings WHERE booking_date BETWEEN ? AND ? ORDER BY booking_date ASC, booking_time ASC',
      [start_date, end_date]
    );

    res.json({
      message: 'Bookings retrieved by date range successfully',
      start_date,
      end_date,
      count: rows.length,
      bookings: rows
    });

  } catch (err) {
    console.error('Error fetching bookings by date range:', err);
    res.status(500).json({ error: 'Failed to fetch bookings by date range.' });
  }
}

// Get available time slots for a specific date
export async function getAvailableTimeSlots(req, res) {
  try {
    const { date } = req.params;
    
    if (!date) {
      return res.status(400).json({ error: 'Date is required.' });
    }

    // Validate date format
    const checkDate = new Date(date);
    if (isNaN(checkDate.getTime())) {
      return res.status(400).json({ error: 'Please provide a valid date.' });
    }

    // Get all time slots (assuming business hours 9 AM to 6 PM)
    const timeSlots = [];
    for (let hour = 9; hour < 18; hour++) {
      timeSlots.push(`${hour.toString().padStart(2, '0')}:00`);
      timeSlots.push(`${hour.toString().padStart(2, '0')}:30`);
    }

    // Get booked time slots for the date
    const [bookedSlots] = await pool.query(
      'SELECT booking_time FROM bookings WHERE booking_date = ? AND status != "cancelled"',
      [date]
    );

    const bookedTimes = bookedSlots.map(slot => slot.booking_time);
    const availableSlots = timeSlots.filter(slot => !bookedTimes.includes(slot));

    res.json({
      message: 'Available time slots retrieved successfully',
      date,
      available_slots: availableSlots,
      booked_slots: bookedTimes,
      total_available: availableSlots.length
    });

  } catch (err) {
    console.error('Error fetching available time slots:', err);
    res.status(500).json({ error: 'Failed to fetch available time slots.' });
  }
}

// Get booking statistics
export async function getBookingStats(req, res) {
  try {
    // Total bookings
    const [totalResult] = await pool.query('SELECT COUNT(*) as total FROM bookings');
    
    // Bookings by status
    const [statusResult] = await pool.query(
      'SELECT status, COUNT(*) as count FROM bookings GROUP BY status'
    );

    // Bookings by service
    const [serviceResult] = await pool.query(
      'SELECT service, COUNT(*) as count FROM bookings GROUP BY service ORDER BY count DESC'
    );

    // Recent bookings (last 7 days)
    const [recentResult] = await pool.query(
      'SELECT COUNT(*) as recent FROM bookings WHERE created_at >= DATE_SUB(NOW(), INTERVAL 7 DAY)'
    );

    // Today's bookings
    const [todayResult] = await pool.query(
      'SELECT COUNT(*) as today FROM bookings WHERE booking_date = CURDATE()'
    );

    res.json({
      message: 'Booking statistics retrieved successfully',
      stats: {
        total: totalResult[0].total,
        recent: recentResult[0].recent,
        today: todayResult[0].today,
        byStatus: statusResult,
        byService: serviceResult
      }
    });

  } catch (err) {
    console.error('Error fetching booking statistics:', err);
    res.status(500).json({ error: 'Failed to fetch booking statistics.' });
  }
}

// Get reminder service status
export async function getReminderServiceStatus(req, res) {
  try {
    const status = bookingReminderService.getStatus();
    res.json({
      message: 'Reminder service status retrieved successfully',
      status
    });
  } catch (err) {
    console.error('Error fetching reminder service status:', err);
    res.status(500).json({ error: 'Failed to fetch reminder service status.' });
  }
}

// Manually trigger reminder check
export async function triggerReminderCheck(req, res) {
  try {
    await bookingReminderService.checkUpcomingBookings();
    res.json({
      message: 'Reminder check triggered successfully',
      timestamp: new Date().toISOString()
    });
  } catch (err) {
    console.error('Error triggering reminder check:', err);
    res.status(500).json({ error: 'Failed to trigger reminder check.' });
  }
}

// Send test reminder email
export async function sendTestReminder(req, res) {
  try {
    const { bookingId } = req.params;
    
    // Get the booking
    const [bookings] = await pool.query(
      'SELECT * FROM bookings WHERE id = ?',
      [bookingId]
    );
    
    if (bookings.length === 0) {
      return res.status(404).json({ error: 'Booking not found.' });
    }
    
    const booking = bookings[0];
    
    // Send test reminder
    const result = await bookingReminderService.sendReminderForBooking(booking);
    
    if (result.success) {
      res.json({
        message: 'Test reminder sent successfully',
        booking: booking
      });
    } else {
      res.status(500).json({
        error: 'Failed to send test reminder',
        details: result.error
      });
    }
  } catch (err) {
    console.error('Error sending test reminder:', err);
    res.status(500).json({ error: 'Failed to send test reminder.' });
  }
} 
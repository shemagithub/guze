import express from 'express';
import {
  createBooking,
  getBookings,
  getBookingById,
  updateBooking,
  deleteBooking,
  searchBookings,
  getBookingsByDateRange,
  getAvailableTimeSlots,
  getBookingStats,
  getReminderServiceStatus,
  triggerReminderCheck,
  sendTestReminder
} from '../controllers/booking.js';

const router = express.Router();

// Create new booking
router.post('/', createBooking);

// Get all bookings
router.get('/', getBookings);

// Get booking statistics
router.get('/stats', getBookingStats);

// Get reminder service status
router.get('/reminder-status', getReminderServiceStatus);

// Manually trigger reminder check
router.post('/trigger-reminder-check', triggerReminderCheck);

// Search bookings
router.get('/search', searchBookings);

// Get bookings by date range
router.get('/date-range', getBookingsByDateRange);

// Get available time slots for a specific date
router.get('/available-slots/:date', getAvailableTimeSlots);

// Send test reminder for a booking
router.post('/:id/send-test-reminder', sendTestReminder);

// Get booking by ID
router.get('/:id', getBookingById);

// Update booking
router.put('/:id', updateBooking);

// Delete booking
router.delete('/:id', deleteBooking);

export default router; 
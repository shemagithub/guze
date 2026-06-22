# Email Reminder System for Bookings

## Overview

The email reminder system automatically sends email notifications to customers for their upcoming bookings. The system includes:

- **Confirmation Emails**: Sent immediately when a booking is created
- **Reminder Emails**: Sent when the booking time matches the current time
- **Advance Reminders**: Sent 1 hour before the appointment (optional)

## Features

### 🎯 Core Functionality
- **Automatic Reminders**: Sends emails when booking time matches current time
- **Confirmation Emails**: Immediate confirmation when booking is created
- **Duplicate Prevention**: Prevents sending multiple reminders for the same booking
- **Database Tracking**: Records all sent reminders in the database
- **Error Handling**: Comprehensive error handling and logging

### 📧 Email Types

#### 1. Booking Confirmation Email
- Sent immediately after booking creation
- Includes all booking details
- Professional HTML template
- Confirmation of appointment details

#### 2. Booking Reminder Email
- Sent when booking time matches current time
- Includes appointment details and important notes
- Reminds customer to arrive 10 minutes early
- Professional reminder template

### ⚙️ Technical Implementation

#### Database Tables

**bookings** table:
```sql
CREATE TABLE bookings (
  id INT AUTO_INCREMENT PRIMARY KEY,
  service VARCHAR(255) NOT NULL,
  number_of_people INT NOT NULL DEFAULT 1,
  booking_date DATE NOT NULL,
  booking_time TIME NOT NULL,
  first_name VARCHAR(100) NOT NULL,
  last_name VARCHAR(100) NOT NULL,
  phone VARCHAR(30) NULL,
  email VARCHAR(255) NOT NULL,
  status ENUM('pending', 'confirmed', 'cancelled', 'completed') DEFAULT 'pending',
  notes TEXT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);
```

**booking_reminders** table:
```sql
CREATE TABLE booking_reminders (
  id INT AUTO_INCREMENT PRIMARY KEY,
  booking_id INT NOT NULL,
  reminder_type ENUM('immediate', 'advance') NOT NULL,
  reminder_date DATE NOT NULL,
  sent_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uniq_booking_reminder (booking_id, reminder_type, reminder_date)
);
```

#### Service Architecture

**BookingReminderService** (`backend/services/bookingReminderService.js`):
- Singleton service that manages all reminder operations
- Cron job scheduler for automatic checking
- Memory-based duplicate prevention
- Database tracking of sent reminders

**EmailService** (`backend/services/emailService.js`):
- Enhanced with booking-specific email templates
- HTML email templates with professional styling
- Error handling and logging

## API Endpoints

### Reminder Management

#### Get Reminder Service Status
```http
GET /api/bookings/reminder-status
```

Response:
```json
{
  "message": "Reminder service status retrieved successfully",
  "status": {
    "isRunning": true,
    "trackingSize": 5,
    "lastCheck": "2024-01-15T10:30:00.000Z"
  }
}
```

#### Trigger Manual Reminder Check
```http
POST /api/bookings/trigger-reminder-check
```

Response:
```json
{
  "message": "Reminder check triggered successfully",
  "timestamp": "2024-01-15T10:30:00.000Z"
}
```

#### Send Test Reminder
```http
POST /api/bookings/:id/send-test-reminder
```

Response:
```json
{
  "message": "Test reminder sent successfully",
  "booking": {
    "id": 1,
    "service": "Haircut & Styling",
    "first_name": "John",
    "last_name": "Doe",
    "email": "john@example.com",
    "booking_date": "2024-01-15",
    "booking_time": "10:00:00"
  }
}
```

## Configuration

### Environment Variables

Add these to your `.env` file:

```env
# Email Configuration
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_USER=your-email@gmail.com
EMAIL_PASSWORD=your-app-password
```

### Email Templates

The system uses HTML email templates with:
- Professional styling
- Responsive design
- Brand colors and fonts
- Clear call-to-actions
- Important information highlighted

## Usage

### Automatic Operation

The system runs automatically once started:

1. **Service Startup**: Automatically starts when the backend server starts
2. **Cron Jobs**: Runs every minute to check for upcoming bookings
3. **Email Sending**: Sends reminders when booking time matches current time
4. **Database Tracking**: Records all sent reminders

### Manual Testing

#### Test Email Reminders
```bash
cd backend
node test_email_reminders.js
```

#### Check Service Status
```bash
curl http://localhost:5000/api/bookings/reminder-status
```

#### Trigger Manual Check
```bash
curl -X POST http://localhost:5000/api/bookings/trigger-reminder-check
```

## Email Templates

### Confirmation Email Template
- **Subject**: "Booking Confirmation - [Service Name]"
- **Content**: 
  - Welcome message
  - Complete booking details
  - Reminder about upcoming reminder email
  - Contact information

### Reminder Email Template
- **Subject**: "Reminder: Your [Service Name] appointment is coming up!"
- **Content**:
  - Friendly reminder message
  - Appointment details
  - Important notes (arrive 10 minutes early, bring ID, etc.)
  - Contact information

## Monitoring and Logging

### Console Logs
The system provides detailed logging:
- Service startup/shutdown
- Email sending attempts
- Success/failure notifications
- Error details

### Database Tracking
All sent reminders are tracked in the `booking_reminders` table:
- Prevents duplicate emails
- Provides audit trail
- Enables analytics

## Error Handling

### Email Failures
- Logs detailed error information
- Continues processing other bookings
- Does not crash the service

### Database Errors
- Graceful error handling
- Continues operation
- Logs database issues

### Service Errors
- Automatic recovery
- Detailed error logging
- Status reporting

## Performance Considerations

### Memory Management
- Automatic cleanup of old reminder tracking
- Efficient memory usage
- Prevents memory leaks

### Database Optimization
- Indexed queries for fast lookups
- Efficient date/time comparisons
- Minimal database load

### Email Rate Limiting
- Respects email service limits
- Prevents spam
- Professional email practices

## Troubleshooting

### Common Issues

#### 1. Emails Not Sending
- Check email configuration in `.env`
- Verify email service credentials
- Check console logs for errors

#### 2. Service Not Running
- Check if service started successfully
- Look for startup errors in console
- Verify database connection

#### 3. Duplicate Emails
- Check `booking_reminders` table
- Verify duplicate prevention logic
- Check memory tracking

### Debug Commands

```bash
# Check service status
curl http://localhost:5000/api/bookings/reminder-status

# Trigger manual check
curl -X POST http://localhost:5000/api/bookings/trigger-reminder-check

# Send test reminder
curl -X POST http://localhost:5000/api/bookings/1/send-test-reminder
```

## Security Considerations

### Email Security
- Uses secure SMTP connections
- Validates email addresses
- Prevents email injection

### Data Protection
- No sensitive data in logs
- Secure database connections
- Proper error handling

## Future Enhancements

### Potential Improvements
- **SMS Reminders**: Add SMS notification support
- **Multiple Reminder Times**: Configurable reminder intervals
- **Email Templates**: Customizable email templates
- **Analytics**: Detailed email analytics and reporting
- **Webhooks**: Integration with external services
- **Multi-language**: Support for multiple languages

### Advanced Features
- **Calendar Integration**: Sync with Google Calendar
- **Rescheduling**: Allow customers to reschedule via email
- **Feedback Collection**: Post-appointment feedback emails
- **Marketing**: Promotional emails for future bookings

## Support

For technical support or feature requests:
1. Check the console logs for error details
2. Verify email configuration
3. Test with the provided test scripts
4. Check database connectivity
5. Review the troubleshooting section

The system is designed to be robust and self-healing, with comprehensive error handling and logging to help diagnose any issues.

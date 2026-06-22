# Booking Management System

This document describes the complete booking management system that has been integrated into the Free Admin Dashboard.

## Features

### 🎯 Core Functionality
- **Create Bookings**: Add new service bookings with customer details
- **View Bookings**: Display all bookings in a comprehensive table
- **Edit Bookings**: Update existing booking information
- **Delete Bookings**: Remove bookings with confirmation dialog
- **Search & Filter**: Find bookings by name, email, service, date, or status

### 📊 Dashboard Features
- **Statistics Cards**: Display total bookings, today's bookings, weekly bookings, and confirmed bookings
- **Real-time Updates**: Statistics and data refresh automatically after operations
- **Export Functionality**: Export bookings to CSV format
- **Responsive Design**: Works on desktop and mobile devices

### 🔍 Advanced Filtering
- **Text Search**: Search by customer name, email, phone, or notes
- **Status Filter**: Filter by pending, confirmed, cancelled, or completed
- **Service Filter**: Filter by specific services
- **Date Filter**: Filter by specific booking date
- **Clear Filters**: Reset all filters with one click

### 📱 User Interface
- **Modal Forms**: Clean, user-friendly forms for creating and editing bookings
- **Confirmation Dialogs**: Safe deletion with confirmation prompts
- **Loading States**: Visual feedback during API operations
- **Error Handling**: Clear error messages for failed operations
- **Dark Mode Support**: Full dark/light theme compatibility

## API Integration

The system integrates with the backend booking API endpoints:

### Endpoints Used
- `GET /api/bookings` - Fetch all bookings
- `POST /api/bookings` - Create new booking
- `PUT /api/bookings/:id` - Update booking
- `DELETE /api/bookings/:id` - Delete booking
- `GET /api/bookings/search` - Search bookings with filters
- `GET /api/bookings/stats` - Get booking statistics
- `GET /api/bookings/available-slots/:date` - Get available time slots
- `GET /api/bookings/date-range` - Get bookings by date range

### Data Structure
```typescript
interface Booking {
  id: number;
  service: string;
  number_of_people: number;
  booking_date: string;
  booking_time: string;
  first_name: string;
  last_name: string;
  phone?: string;
  email: string;
  status?: string;
  notes?: string;
  created_at?: string;
  updated_at?: string;
}
```

## Components

### 1. BookingsTable
- Displays bookings in a responsive table format
- Includes action buttons for view, edit, and delete
- Shows loading states and empty states
- Handles confirmation dialogs for deletions

### 2. BookingForm
- Modal form for creating and editing bookings
- Form validation with error messages
- Service selection dropdown
- Time slot selection
- Status management

### 3. BookingDetails
- Modal for viewing detailed booking information
- Clean, organized display of all booking data
- Read-only view with close functionality

### 4. Enhanced Pagination
- Configurable rows per page
- Page navigation with ellipsis for large datasets
- Responsive design

## Usage

### Accessing the Booking System
1. Navigate to `/bookings` in the admin dashboard
2. The system will automatically load all bookings and statistics

### Creating a New Booking
1. Click the "Add booking" button
2. Fill in the required fields (marked with *)
3. Select service, date, and time
4. Add customer information
5. Click "Create Booking"

### Editing a Booking
1. Click the edit icon (pencil) next to any booking
2. Modify the desired fields
3. Click "Update Booking"

### Viewing Booking Details
1. Click the view icon (eye) next to any booking
2. Review all booking information
3. Click "Close" to return to the list

### Searching and Filtering
1. Use the search box to find bookings by name, email, or phone
2. Use the dropdown filters for status, service, or date
3. Click "Clear Filters" to reset all filters

### Exporting Data
1. Click the "Export" button
2. A CSV file will be downloaded with all current bookings

## Technical Details

### State Management
- Uses React hooks for local state management
- Implements proper loading and error states
- Debounced search for better performance

### API Error Handling
- Comprehensive error handling for all API calls
- User-friendly error messages
- Automatic retry mechanisms where appropriate

### Performance Optimizations
- Debounced search input (500ms delay)
- Efficient re-rendering with proper dependency arrays
- Lazy loading of modal components

### Security
- All API calls include authentication headers
- Input validation on both client and server side
- XSS protection through proper data sanitization

## Future Enhancements

### Potential Improvements
- **Calendar View**: Add a calendar interface for booking visualization
- **Bulk Operations**: Select multiple bookings for bulk actions
- **Email Notifications**: Send confirmation emails to customers
- **SMS Integration**: Send SMS reminders for upcoming bookings
- **Recurring Bookings**: Support for recurring appointment scheduling
- **Payment Integration**: Handle booking payments
- **Customer Portal**: Allow customers to manage their own bookings
- **Analytics Dashboard**: Advanced reporting and analytics
- **Mobile App**: Native mobile application for booking management

### Technical Improvements
- **Real-time Updates**: WebSocket integration for live updates
- **Offline Support**: PWA capabilities for offline booking management
- **Advanced Search**: Full-text search with Elasticsearch
- **Caching**: Redis caching for improved performance
- **Microservices**: Break down into smaller, focused services

## Troubleshooting

### Common Issues
1. **API Connection Errors**: Check if the backend server is running on port 5000
2. **Authentication Issues**: Ensure valid authentication token is present
3. **Form Validation Errors**: Check that all required fields are filled
4. **Date/Time Conflicts**: The system prevents double-booking of time slots

### Debug Mode
- Open browser developer tools to see detailed error messages
- Check the Network tab for failed API requests
- Review console logs for JavaScript errors

## Support

For technical support or feature requests, please refer to the main project documentation or contact the development team.

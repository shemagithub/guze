# Password Reset Setup Guide

## 🚀 Quick Setup

The password reset functionality has been implemented! Follow these steps to get it working:

### 1. Add Database Fields

Run the database migration to add the required fields:

```bash
cd backend
node add_reset_password_fields.js
```

This will add:
- `reset_password_token` (VARCHAR(255))
- `reset_password_expiry` (TIMESTAMP)
- Indexes for better performance

### 2. Update Environment Variables

Add these to your `.env` file:

```env
# Frontend URL for reset links
FRONTEND_URL=http://localhost:3000

# Email configuration (if not already set)
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_USER=your-email@gmail.com
EMAIL_PASSWORD=your-app-password
```

### 3. Test the Endpoints

Test that all endpoints are working:

```bash
cd backend
node test_password_reset.js
```

### 4. Restart Backend Server

```bash
cd backend
npm start
# or
npm run dev
```

## 🔧 Implementation Details

### New Backend Endpoints

1. **POST /api/auth/forgot-password**
   - Request: `{ "email": "user@example.com" }`
   - Response: `{ "message": "Password reset instructions sent to your email!", "success": true }`

2. **POST /api/auth/verify-reset-token**
   - Request: `{ "token": "abc123..." }`
   - Response: `{ "message": "Token is valid", "valid": true }`

3. **POST /api/auth/reset-password**
   - Request: `{ "token": "abc123...", "newPassword": "newpassword123" }`
   - Response: `{ "message": "Password reset successfully!", "success": true }`

### Frontend Integration

The frontend is already updated to work with these endpoints:

1. **Reset Request Flow:**
   - User clicks "I forgot my password"
   - User enters email and clicks "Send Reset Link"
   - Backend sends email with reset link

2. **Password Reset Flow:**
   - User clicks link in email
   - Frontend detects token in URL
   - Frontend shows new password form
   - User enters new password and submits

### Email Template

The reset email includes:
- Professional HTML design
- Reset button with secure token
- 1-hour expiry notice
- Security warnings
- Fallback text link

## 🧪 Testing

### Test with Real User

1. Make sure you have a user in your database
2. Go to the login page
3. Click "I forgot my password"
4. Enter the user's email
5. Check your email for the reset link
6. Click the link and set a new password

### Test Database Migration

```bash
# Check if fields were added
mysql -u root -p
USE guze;
DESCRIBE users;
```

You should see:
- `reset_password_token`
- `reset_password_expiry`

## 🔒 Security Features

- **Secure Tokens**: Cryptographically secure random tokens
- **Token Expiry**: 1-hour expiration time
- **Password Hashing**: New passwords are properly hashed
- **Token Cleanup**: Used tokens are automatically cleared
- **Email Validation**: Proper email format validation
- **Rate Limiting**: Consider adding rate limiting for production

## 🐛 Troubleshooting

### Common Issues

1. **404 Error on Endpoints**
   - Make sure backend server is running
   - Check that routes are properly imported in `index.js`

2. **Database Error**
   - Run the migration script: `node add_reset_password_fields.js`
   - Check database connection

3. **Email Not Sending**
   - Check email configuration in `.env`
   - Verify Gmail app password is correct
   - Check spam folder

4. **Token Not Working**
   - Check if token is expired (1 hour limit)
   - Verify database fields were added correctly
   - Check server logs for errors

### Debug Steps

1. Check server logs for detailed error messages
2. Test endpoints individually with curl or Postman
3. Verify database schema has the new fields
4. Check email service configuration

## 📱 Frontend Features

The frontend now includes:

- **Automatic Token Detection**: Detects reset tokens in URL
- **New Password Form**: Secure password input with confirmation
- **Validation**: Client-side validation for password requirements
- **Error Handling**: Comprehensive error messages
- **Success Feedback**: Clear success messages and redirects
- **Responsive Design**: Works on all device sizes

## 🎉 You're All Set!

The password reset functionality is now fully implemented and ready to use. Users can:

1. Request password reset via email
2. Click secure reset links
3. Set new passwords
4. Login with new credentials

The system is secure, user-friendly, and production-ready!

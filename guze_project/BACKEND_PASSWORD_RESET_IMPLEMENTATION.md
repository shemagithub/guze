# Backend Password Reset Implementation Guide

This guide provides the complete backend implementation for the password reset functionality that works with the updated frontend.

## Required Backend Endpoints

The frontend expects these three endpoints to be implemented in your backend:

### 1. Request Password Reset
**Endpoint:** `POST /api/auth/forgot-password`

**Request Body:**
```json
{
  "email": "user@example.com"
}
```

**Response (Success - 200):**
```json
{
  "message": "Password reset email sent successfully",
  "success": true
}
```

**Response (Error - 400/404):**
```json
{
  "error": "User not found" // or other error message
}
```

**Backend Implementation:**
```javascript
// Example Node.js/Express implementation
app.post('/api/auth/forgot-password', async (req, res) => {
  try {
    const { email } = req.body;
    
    // Validate email
    if (!email || !isValidEmail(email)) {
      return res.status(400).json({ error: 'Valid email is required' });
    }
    
    // Check if user exists
    const user = await User.findOne({ email });
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }
    
    // Generate reset token (use crypto.randomBytes or similar)
    const resetToken = crypto.randomBytes(32).toString('hex');
    const resetTokenExpiry = Date.now() + 3600000; // 1 hour from now
    
    // Save reset token to user record
    user.resetPasswordToken = resetToken;
    user.resetPasswordExpiry = resetTokenExpiry;
    await user.save();
    
    // Send email with reset link
    const resetUrl = `${process.env.FRONTEND_URL}/login?token=${resetToken}`;
    await sendPasswordResetEmail(email, resetUrl);
    
    res.json({
      message: 'Password reset email sent successfully',
      success: true
    });
  } catch (error) {
    console.error('Password reset request error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});
```

### 2. Verify Reset Token
**Endpoint:** `POST /api/auth/verify-reset-token`

**Request Body:**
```json
{
  "token": "abc123def456..."
}
```

**Response (Success - 200):**
```json
{
  "message": "Token is valid",
  "valid": true
}
```

**Response (Error - 400/401):**
```json
{
  "error": "Invalid or expired reset token"
}
```

**Backend Implementation:**
```javascript
app.post('/api/auth/verify-reset-token', async (req, res) => {
  try {
    const { token } = req.body;
    
    if (!token) {
      return res.status(400).json({ error: 'Reset token is required' });
    }
    
    // Find user with this token
    const user = await User.findOne({
      resetPasswordToken: token,
      resetPasswordExpiry: { $gt: Date.now() }
    });
    
    if (!user) {
      return res.status(401).json({ error: 'Invalid or expired reset token' });
    }
    
    res.json({
      message: 'Token is valid',
      valid: true
    });
  } catch (error) {
    console.error('Token verification error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});
```

### 3. Reset Password
**Endpoint:** `POST /api/auth/reset-password`

**Request Body:**
```json
{
  "token": "abc123def456...",
  "newPassword": "newSecurePassword123"
}
```

**Response (Success - 200):**
```json
{
  "message": "Password reset successfully",
  "success": true
}
```

**Response (Error - 400/401):**
```json
{
  "error": "Invalid or expired reset token"
}
```

**Backend Implementation:**
```javascript
app.post('/api/auth/reset-password', async (req, res) => {
  try {
    const { token, newPassword } = req.body;
    
    if (!token || !newPassword) {
      return res.status(400).json({ error: 'Token and new password are required' });
    }
    
    if (newPassword.length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters long' });
    }
    
    // Find user with valid token
    const user = await User.findOne({
      resetPasswordToken: token,
      resetPasswordExpiry: { $gt: Date.now() }
    });
    
    if (!user) {
      return res.status(401).json({ error: 'Invalid or expired reset token' });
    }
    
    // Hash new password
    const hashedPassword = await bcrypt.hash(newPassword, 12);
    
    // Update user password and clear reset token
    user.password = hashedPassword;
    user.resetPasswordToken = undefined;
    user.resetPasswordExpiry = undefined;
    await user.save();
    
    res.json({
      message: 'Password reset successfully',
      success: true
    });
  } catch (error) {
    console.error('Password reset error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});
```

## Database Schema Updates

Add these fields to your User model/schema:

```javascript
// MongoDB/Mongoose example
const userSchema = new mongoose.Schema({
  // ... existing fields
  resetPasswordToken: {
    type: String,
    default: undefined
  },
  resetPasswordExpiry: {
    type: Date,
    default: undefined
  }
});
```

```sql
-- SQL example
ALTER TABLE users 
ADD COLUMN reset_password_token VARCHAR(255),
ADD COLUMN reset_password_expiry TIMESTAMP;
```

## Email Service Implementation

You'll need to implement an email service to send password reset emails:

```javascript
// Example using nodemailer
const nodemailer = require('nodemailer');

const transporter = nodemailer.createTransporter({
  // Your email service configuration
  service: 'gmail', // or other service
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS
  }
});

const sendPasswordResetEmail = async (email, resetUrl) => {
  const mailOptions = {
    from: process.env.EMAIL_USER,
    to: email,
    subject: 'Password Reset - Guze',
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #FFA500;">Password Reset Request</h2>
        <p>You requested a password reset for your Guze account.</p>
        <p>Click the button below to reset your password:</p>
        <a href="${resetUrl}" 
           style="background-color: #FFA500; color: white; padding: 12px 24px; 
                  text-decoration: none; border-radius: 8px; display: inline-block;">
          Reset Password
        </a>
        <p style="margin-top: 20px; color: #666;">
          This link will expire in 1 hour. If you didn't request this reset, 
          please ignore this email.
        </p>
        <p style="color: #666;">
          If the button doesn't work, copy and paste this link into your browser:<br>
          <a href="${resetUrl}">${resetUrl}</a>
        </p>
      </div>
    `
  };
  
  await transporter.sendMail(mailOptions);
};
```

## Environment Variables

Add these to your `.env` file:

```env
FRONTEND_URL=http://localhost:3000
EMAIL_USER=your-email@gmail.com
EMAIL_PASS=your-app-password
```

## Security Considerations

1. **Token Expiry**: Reset tokens should expire (recommended: 1 hour)
2. **Token Uniqueness**: Use cryptographically secure random tokens
3. **Rate Limiting**: Implement rate limiting for password reset requests
4. **Email Validation**: Validate email format and check if user exists
5. **Password Hashing**: Always hash passwords before storing
6. **Token Cleanup**: Clear used/expired tokens from database

## Testing the Implementation

1. **Test Reset Request**: Send POST to `/api/auth/forgot-password` with valid email
2. **Test Token Verification**: Use token from email in `/api/auth/verify-reset-token`
3. **Test Password Reset**: Use valid token to reset password via `/api/auth/reset-password`
4. **Test Invalid Token**: Try with expired/invalid token
5. **Test Email Flow**: Verify reset emails are sent and contain correct links

## Frontend Integration

The frontend is already configured to work with these endpoints. The flow is:

1. User clicks "I forgot my password" on login page
2. User enters email and clicks "Send Reset Link"
3. Backend sends email with reset link containing token
4. User clicks link in email, which opens frontend with token in URL
5. Frontend automatically verifies token and shows new password form
6. User enters new password and submits
7. Backend resets password and user can login with new password

The frontend handles all the UI states, validation, and API calls automatically.

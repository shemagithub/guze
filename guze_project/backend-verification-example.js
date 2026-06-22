// Example backend routes for verification (add these to your backend)

// In your backend routes file (e.g., routes/auth.js)
import express from 'express';
import { sendVerificationCode, verifyCode } from '../controllers/authController.js';

const router = express.Router();

// Send verification code
router.post('/send-verification', async (req, res) => {
  try {
    const { email } = req.body;
    
    // Generate 6-digit code
    const code = Math.floor(100000 + Math.random() * 900000).toString();
    
    // Store code in database with expiration (5 minutes)
    await pool.query(
      'INSERT INTO verification_codes (email, code, expires_at) VALUES (?, ?, DATE_ADD(NOW(), INTERVAL 5 MINUTE))',
      [email, code]
    );
    
    // Send email with verification code
    // You can use nodemailer, sendgrid, or any email service
    console.log('Verification code for', email, ':', code);
    
    res.json({
      message: 'Verification code sent successfully',
      email: email
    });
  } catch (error) {
    console.error('Error sending verification code:', error);
    res.status(500).json({ error: 'Failed to send verification code' });
  }
});

// Verify code
router.post('/verify', async (req, res) => {
  try {
    const { email, code } = req.body;
    
    // Check if code exists and is valid
    const [rows] = await pool.query(
      'SELECT * FROM verification_codes WHERE email = ? AND code = ? AND expires_at > NOW()',
      [email, code]
    );
    
    if (rows.length === 0) {
      return res.status(400).json({ error: 'Invalid or expired verification code' });
    }
    
    // Update user status to verified
    await pool.query(
      'UPDATE users SET status = ? WHERE email = ?',
      ['verified', email]
    );
    
    // Delete used verification code
    await pool.query(
      'DELETE FROM verification_codes WHERE email = ? AND code = ?',
      [email, code]
    );
    
    res.json({
      message: 'Account verified successfully',
      email: email
    });
  } catch (error) {
    console.error('Error verifying code:', error);
    res.status(500).json({ error: 'Failed to verify code' });
  }
});

export default router;

// Database table for verification codes:
/*
CREATE TABLE verification_codes (
  id INT AUTO_INCREMENT PRIMARY KEY,
  email VARCHAR(255) NOT NULL,
  code VARCHAR(6) NOT NULL,
  expires_at TIMESTAMP NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
*/

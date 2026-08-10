import { pool } from '../index.js';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcrypt';
import crypto from 'crypto';
import { generateVerificationCode, sendVerificationEmail, sendPasswordResetEmail, sendPasswordResetVerificationEmail } from '../services/emailService.js';
import { logUserLogin } from '../services/loginHistoryService.js';

export async function login(req, res) {
  try {
    const email = String(req.body?.email || '').trim().toLowerCase();
    const { password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required.' });
    }

    // Test database connection first
    try {
      await pool.query('SELECT 1 as test');
      
      // Check if users table exists
      try {
        await pool.query('DESCRIBE users');
      } catch (tableError) {
        return res.status(500).json({ error: 'Users table not found.' });
      }
    } catch (dbError) {
      return res.status(500).json({ error: 'Database connection failed.' });
    }

    // Find user by email
    let [users] = await pool.query('SELECT * FROM users WHERE LOWER(email) = ? LIMIT 1', [email]);
    
    if (users.length === 0) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    const user = users[0];

    // Check if password matches - handle both plain text and hashed passwords
    let isPasswordValid = false;
    
    // First try to compare as plain text (for legacy users)
    if (user.password === password) {
      isPasswordValid = true;
    } else {
      // Try to compare as hashed password (for new users)
      try {
        isPasswordValid = await bcrypt.compare(password, user.password);
      } catch (bcryptError) {
        isPasswordValid = false;
      }
    }
    
    if (!isPasswordValid) {
      // Log failed login attempt
      try {
        await logUserLogin(user.id || user.Name, {
          ipAddress: req.ip || req.connection.remoteAddress,
          userAgent: req.headers['user-agent'],
          loginMethod: 'email',
          success: false
        });
      } catch (logError) {
        // Log error silently
      }
      
      return res.status(401).json({ error: 'Invalid email or password.' });
    }
    

    // Check if email is verified — unverified users must complete OTP first
    if (!user.email_verified) {
      return res.status(401).json({ 
        error: 'Please verify your email before logging in.',
        needsVerification: true,
        email: user.email || user.Email
      });
    }

    // Create JWT token
    const token = jwt.sign(
      { 
        userId: user.id || user.Name, 
        email: user.email || user.Email, 
        role: user.role || user.Role 
      },
      process.env.JWT_SECRET || 'your-secret-key',
      { expiresIn: '24h' }
    );

    // Return user data (excluding password) and token
    const { password: _, ...userWithoutPassword } = user;
    
    console.log('Login successful:', { 
      userId: user.id || user.Name,
      email: user.email || user.Email,
      role: user.role || user.Role
    });

    // Log successful login
    try {
      await logUserLogin(user.id || user.Name, {
        ipAddress: req.ip || req.connection.remoteAddress,
        userAgent: req.headers['user-agent'],
        loginMethod: 'email',
        success: true
      });
    } catch (logError) {
      console.error('Failed to log login history:', logError);
      // Don't fail the login if logging fails
    }
    
    res.json({
      message: 'Login successful',
      user: userWithoutPassword,
      token
    });

  } catch (err) {
    console.error('Error during login:', err);
    res.status(500).json({ error: 'Failed to login.' });
  }
}

export async function register(req, res) {
  try {
    const { Name, email, password, Role = 'user', Status = 'active' } = req.body;

    if (!Name || !email || !password) {
      return res.status(400).json({ error: 'Name, email, and password are required.' });
    }

    // Check if user already exists - handle both possible column name variations
    let [existingUsers] = await pool.query('SELECT * FROM users WHERE email = ?', [email]);
    
    // If no user found with 'email', try with 'Email'
    if (existingUsers.length === 0) {
      [existingUsers] = await pool.query('SELECT * FROM users WHERE Email = ?', [email]);
    }
    
    if (existingUsers.length > 0) {
      return res.status(400).json({ error: 'User with this email already exists.' });
    }

    // Hash password (in production, always hash passwords)
    // For now, storing password as plain text - should be hashed in production
    const hashedPassword = password;

    // Generate verification code
    const verificationCode = generateVerificationCode();
    const verificationExpires = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes

    // Create new user with verification
    const [result] = await pool.query(
      'INSERT INTO users (Name, email, password, Role, Status, verification_code, verification_code_expires_at, email_verified) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
      [Name, email, hashedPassword, Role, Status, verificationCode, verificationExpires, false]
    );

    // Send verification email
    const emailResult = await sendVerificationEmail(email, verificationCode, Name);
    
    if (!emailResult.success) {
      console.error('Failed to send verification email:', emailResult.error);
      // Continue with user creation even if email fails
    }

    // Create JWT token
    const token = jwt.sign(
      { 
        userId: result.insertId, 
        email, 
        role: Role 
      },
      process.env.JWT_SECRET || 'your-secret-key',
      { expiresIn: '24h' }
    );

    res.status(201).json({
      message: 'User registered successfully. Please check your email for verification code.',
      user: {
        id: result.insertId,
        Name,
        email,
        Role,
        Status,
        email_verified: false
      },
      token,
      emailSent: emailResult.success
    });

  } catch (err) {
    console.error('Error during registration:', err);
    res.status(500).json({ error: 'Failed to register user.' });
  }
}

// Email verification function
export async function verifyEmail(req, res) {
  try {
    const email = String(req.body?.email || '').trim().toLowerCase();
    const verificationCode = String(req.body?.verificationCode || req.body?.code || '')
      .trim()
      .replace(/\D/g, '');

    if (!email || !verificationCode) {
      return res.status(400).json({
        error: 'Email and verification code are required.'
      });
    }

    if (verificationCode.length !== 6) {
      return res.status(400).json({
        error: 'Please enter the 6-digit verification code from your email.',
      });
    }

    const [users] = await pool.query(
      'SELECT id, name, email, verification_code, verification_code_expires_at, email_verified FROM users WHERE LOWER(email) = ? LIMIT 1',
      [email]
    );

    if (users.length === 0) {
      return res.status(400).json({
        error: 'No account found for this email. Please register first.',
      });
    }

    const user = users[0];

    if (user.email_verified) {
      return res.status(200).json({
        message: 'Email is already verified. You can sign in.',
        alreadyVerified: true,
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          email_verified: true
        }
      });
    }

    if (!user.verification_code) {
      return res.status(400).json({
        error: 'No verification code is active. Please request a new code.',
        canResend: true,
      });
    }

    if (new Date() > new Date(user.verification_code_expires_at)) {
      return res.status(400).json({
        error: 'Verification code has expired. Please request a new one.',
        canResend: true,
      });
    }

    if (String(user.verification_code).trim() !== verificationCode) {
      return res.status(400).json({
        error: 'Invalid verification code. Check your email and try again.',
      });
    }

    await pool.query(
      'UPDATE users SET email_verified = TRUE, email_verified_at = NOW(), verification_code = NULL, verification_code_expires_at = NULL WHERE id = ?',
      [user.id]
    );

    res.json({
      message: 'Email verified successfully! You can now sign in.',
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        email_verified: true
      }
    });

  } catch (err) {
    console.error('Error verifying email:', err);
    res.status(500).json({ error: 'Failed to verify email.' });
  }
}

// Resend verification code function
export async function resendVerificationCode(req, res) {
  try {
    const email = String(req.body?.email || '').trim().toLowerCase();

    if (!email) {
      return res.status(400).json({
        error: 'Email is required.'
      });
    }

    const [users] = await pool.query(
      'SELECT id, name, email, email_verified FROM users WHERE LOWER(email) = ? LIMIT 1',
      [email]
    );

    if (users.length === 0) {
      return res.status(404).json({
        error: 'User not found.'
      });
    }

    const user = users[0];

    if (user.email_verified) {
      return res.status(400).json({
        error: 'Email is already verified. You can sign in.',
        alreadyVerified: true,
      });
    }

    const verificationCode = generateVerificationCode();
    const verificationExpires = new Date(Date.now() + 10 * 60 * 1000);

    await pool.query(
      'UPDATE users SET verification_code = ?, verification_code_expires_at = ? WHERE id = ?',
      [verificationCode, verificationExpires, user.id]
    );

    const emailResult = await sendVerificationEmail(email, verificationCode, user.name);

    if (!emailResult.success) {
      return res.status(500).json({
        error: 'Failed to send verification email. Please try again.'
      });
    }

    res.json({
      message: 'Verification code sent successfully. Please check your email.',
      emailSent: true
    });

  } catch (err) {
    console.error('Error resending verification code:', err);
    res.status(500).json({ error: 'Failed to resend verification code.' });
  }
}

export async function verifyToken(req, res) {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || typeof authHeader !== 'string') {
      return res.status(401).json({ error: 'No token provided.' });
    }

    const match = authHeader.trim().match(/^Bearer\s+(.+)$/i);
    const token = (match ? match[1] : authHeader.trim()).trim();

    if (!token || token === 'null' || token === 'undefined') {
      return res.status(401).json({ error: 'No token provided.' });
    }

    if (!/^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/.test(token)) {
      return res.status(401).json({ error: 'Invalid token.' });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'your-secret-key');
    
    // Get user data
    const [users] = await pool.query('SELECT * FROM users WHERE id = ?', [decoded.userId]);
    
    if (users.length === 0) {
      return res.status(401).json({ error: 'Invalid token.' });
    }

    const user = users[0];
    const { password: _, ...userWithoutPassword } = user;

    res.json({
      message: 'Token verified',
      user: userWithoutPassword
    });

  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      return res.status(401).json({ error: 'Session expired. Please log in again.' });
    }
    if (err.name === 'JsonWebTokenError') {
      return res.status(401).json({ error: 'Invalid token.' });
    }
    console.error('Error verifying token:', err);
    res.status(401).json({ error: 'Invalid token.' });
  }
}

// Request password reset with verification code
export async function requestPasswordReset(req, res) {
  try {
    console.log('=== PASSWORD RESET REQUEST RECEIVED ===');
    console.log('Request body:', req.body);
    
    const { email } = req.body;

    if (!email) {
      return res.status(400).json({ error: 'Email is required.' });
    }

    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return res.status(400).json({ error: 'Please enter a valid email address.' });
    }

    // Check if user exists - handle both possible column name variations
    let [users] = await pool.query('SELECT * FROM users WHERE email = ?', [email]);
    
    if (users.length === 0) {
      [users] = await pool.query('SELECT * FROM users WHERE Email = ?', [email]);
    }
    
    if (users.length === 0) {
      return res.status(404).json({ error: 'User not found.' });
    }

    const user = users[0];
    const userName = user.name || user.Name || 'User';

    // Generate verification code (6 digits)
    const verificationCode = generateVerificationCode();
    const verificationExpires = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes

    // Update user with verification code
    await pool.query(
      'UPDATE users SET reset_password_token = ?, reset_password_expires_at = ? WHERE id = ?',
      [verificationCode, verificationExpires, user.id]
    );

    // Send verification code email
    const emailResult = await sendPasswordResetVerificationEmail(email, verificationCode, userName);
    
    if (!emailResult.success) {
      console.error('Failed to send verification code email:', emailResult.error);
      return res.status(500).json({ error: 'Failed to send verification code. Please try again.' });
    }

    console.log('Password reset verification code sent successfully');
    res.json({
      message: 'Verification code sent to your email! Please check your inbox.',
      success: true,
      email: email
    });

  } catch (err) {
    console.error('Error requesting password reset:', err);
    res.status(500).json({ error: 'Failed to process password reset request.' });
  }
}

// Verify password reset verification code
export async function verifyPasswordResetToken(req, res) {
  try {
    console.log('=== VERIFY RESET CODE REQUEST RECEIVED ===');
    console.log('Request body:', req.body);
    
    const { email, code } = req.body;

    if (!email || !code) {
      return res.status(400).json({ error: 'Email and verification code are required.' });
    }

    // Find user with valid verification code
    const [users] = await pool.query(
      'SELECT id, name, email, reset_password_token, reset_password_expires_at FROM users WHERE email = ? AND reset_password_token = ? AND reset_password_expires_at > NOW()',
      [email, code]
    );

    if (users.length === 0) {
      return res.status(401).json({ error: 'Invalid or expired verification code.' });
    }

    console.log('Verification code verified successfully');
    res.json({
      message: 'Verification code is valid. You can now set your new password.',
      valid: true,
      email: email
    });

  } catch (err) {
    console.error('Error verifying reset code:', err);
    res.status(500).json({ error: 'Failed to verify reset code.' });
  }
}

// Reset password with verification code
export async function resetPassword(req, res) {
  try {
    console.log('=== RESET PASSWORD REQUEST RECEIVED ===');
    console.log('Request body:', { email: req.body.email ? 'provided' : 'missing', code: req.body.code ? 'provided' : 'missing', hasPassword: !!req.body.newPassword });
    
    const { email, code, newPassword } = req.body;

    if (!email || !code || !newPassword) {
      return res.status(400).json({ error: 'Email, verification code, and new password are required.' });
    }

    if (newPassword.length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters long.' });
    }

    // Find user with valid verification code
    const [users] = await pool.query(
      'SELECT id, name, email, reset_password_token, reset_password_expires_at FROM users WHERE email = ? AND reset_password_token = ? AND reset_password_expires_at > NOW()',
      [email, code]
    );

    if (users.length === 0) {
      return res.status(401).json({ error: 'Invalid or expired verification code.' });
    }

    const user = users[0];

    // Hash new password
    const hashedPassword = await bcrypt.hash(newPassword, 12);

    // Update user password and clear reset token
    await pool.query(
      'UPDATE users SET password = ?, reset_password_token = NULL, reset_password_expires_at = NULL WHERE id = ?',
      [hashedPassword, user.id]
    );

    console.log('Password reset successfully for user:', user.email);
    res.json({
      message: 'Password reset successfully! You can now login with your new password.',
      success: true
    });

  } catch (err) {
    console.error('Error resetting password:', err);
    res.status(500).json({ error: 'Failed to reset password.' });
  }
} 
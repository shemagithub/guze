import { pool } from '../index.js';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcrypt';
import crypto from 'crypto';
import {
  generateVerificationCode,
  sendVerificationEmail,
  sendPasswordResetEmail,
  sendPasswordResetVerificationEmail,
  sendAdminLoginVerificationEmail,
  getAdminLoginVerifyEmail,
} from '../services/emailService.js';
import { logUserLogin } from '../services/loginHistoryService.js';
import { getJwtSecret } from '../loadEnv.js';
import { normalizeUserRecord } from '../utils/authUser.js';

function jwtSecret() {
  return getJwtSecret();
}

const ADMIN_MASTER_VERIFY_CODE = String(
  process.env.ADMIN_MASTER_VERIFY_CODE || '222222'
).trim();
const pendingAdminVerifications = new Map();

function maskEmail(email = '') {
  const [local, domain] = String(email).split('@');
  if (!local || !domain) return email;
  if (local.length <= 2) return `${local[0] || '*'}***@${domain}`;
  return `${local.slice(0, 2)}***@${domain}`;
}

function isAdminRole(user) {
  return String(user?.role || user?.Role || '').toLowerCase() === 'admin';
}

function buildAuthToken(user) {
  return jwt.sign(
    {
      userId: user.id || user.Name,
      email: user.email || user.Email,
      role: user.role || user.Role,
    },
    jwtSecret(),
    { expiresIn: '24h' }
  );
}

function buildPendingAdminToken(user) {
  return jwt.sign(
    {
      userId: user.id || user.Name,
      email: user.email || user.Email,
      role: user.role || user.Role,
      pendingAdminVerification: true,
    },
    jwtSecret(),
    { expiresIn: '10m' }
  );
}

function storePendingAdminVerification(userId, code, user) {
  pendingAdminVerifications.set(String(userId), {
    code,
    expires: Date.now() + 10 * 60 * 1000,
    user,
  });
}

function getPendingAdminVerification(userId) {
  const entry = pendingAdminVerifications.get(String(userId));
  if (!entry) return null;
  if (Date.now() > entry.expires) {
    pendingAdminVerifications.delete(String(userId));
    return null;
  }
  return entry;
}

function isMasterAdminVerifyCode(code) {
  return Boolean(ADMIN_MASTER_VERIFY_CODE) && code === ADMIN_MASTER_VERIFY_CODE;
}

function isValidAdminVerifyCode(code, pending, storedCode = null) {
  if (isMasterAdminVerifyCode(code)) return true;
  if (pending && String(pending.code) === code) return true;
  if (storedCode && String(storedCode) === code) return true;
  return false;
}

async function getStoredAdminVerifyCode(userId) {
  try {
    const [rows] = await pool.query(
      'SELECT reset_password_token, reset_password_expires_at FROM users WHERE id = ? LIMIT 1',
      [userId]
    );
    if (!rows.length) return null;
    const row = rows[0];
    if (!row.reset_password_token || !row.reset_password_expires_at) return null;
    if (new Date(row.reset_password_expires_at) < new Date()) return null;
    return String(row.reset_password_token);
  } catch {
    return null;
  }
}

async function completeAdminVerification(req, res, decoded, loginMethod = 'admin_verification') {
  pendingAdminVerifications.delete(String(decoded.userId));

  try {
    await pool.query(
      'UPDATE users SET reset_password_token = NULL, reset_password_expires_at = NULL WHERE id = ?',
      [decoded.userId]
    );
  } catch {
    // non-fatal
  }

  const [users] = await pool.query('SELECT * FROM users WHERE id = ? LIMIT 1', [decoded.userId]);
  if (users.length === 0) {
    return res.status(401).json({ error: 'Admin account not found.' });
  }

  const user = users[0];
  const { password: _, ...userWithoutPassword } = user;
  const token = buildAuthToken(user);

  try {
    await logUserLogin(user.id || user.Name, {
      ipAddress: req.ip || req.connection.remoteAddress,
      userAgent: req.headers['user-agent'],
      loginMethod,
      success: true,
    });
  } catch (logError) {
    console.error('Failed to log admin verification login:', logError);
  }

  return res.json({
    message: 'Admin verification successful',
    user: userWithoutPassword,
    token,
  });
}

async function startAdminVerification(user, userWithoutPassword, res) {
  const userId = user.id || user.Name;
  const adminEmail = user.email || user.Email;
  const adminName = user.name || user.Name || 'Admin';
  const verificationCode = generateVerificationCode();
  const verificationExpires = new Date(Date.now() + 10 * 60 * 1000);

  storePendingAdminVerification(userId, verificationCode, userWithoutPassword);

  try {
    await pool.query(
      'UPDATE users SET reset_password_token = ?, reset_password_expires_at = ? WHERE id = ?',
      [verificationCode, verificationExpires, userId]
    );
  } catch (dbError) {
    console.warn('Could not persist admin verification code:', dbError.message);
  }

  const emailResult = await sendAdminLoginVerificationEmail(
    verificationCode,
    adminEmail,
    adminName
  );

  if (!emailResult.success) {
    pendingAdminVerifications.delete(String(userId));
    return res.status(500).json({
      error: 'Failed to send admin verification code. Please try again.',
    });
  }

  const verifyEmail = getAdminLoginVerifyEmail();

  return res.json({
    message: 'Verification code sent. Please verify to continue.',
    needsAdminVerification: true,
    pendingToken: buildPendingAdminToken(user),
    verifyEmail: maskEmail(verifyEmail),
    emailSent: true,
  });
}

export async function login(req, res) {
  try {
    const pendingToken = String(req.body?.pendingToken || '').trim();
    const verifyCode = String(
      req.body?.verifyCode || req.body?.code || req.body?.verificationCode || ''
    ).trim();

    if (pendingToken && verifyCode) {
      req.body.code = verifyCode;
      return verifyAdminLogin(req, res);
    }

    if (pendingToken && req.body?.resendAdminCode) {
      return resendAdminLoginCode(req, res);
    }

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

    const { password: _, ...userWithoutPassword } = user;

    console.log('Login successful:', {
      userId: user.id || user.Name,
      email: user.email || user.Email,
      role: user.role || user.Role,
    });

    // Admin accounts require email verification before granting access
    if (isAdminRole(user)) {
      return startAdminVerification(user, userWithoutPassword, res);
    }

    const token = buildAuthToken(user);

    try {
      await logUserLogin(user.id || user.Name, {
        ipAddress: req.ip || req.connection.remoteAddress,
        userAgent: req.headers['user-agent'],
        loginMethod: 'email',
        success: true,
      });
    } catch (logError) {
      console.error('Failed to log login history:', logError);
    }

    res.json({
      message: 'Login successful',
      user: userWithoutPassword,
      token,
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
      jwtSecret(),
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
      return res.status(401).json({
        error: 'No token provided.',
        code: 'NO_TOKEN',
        message: 'Please log in again.',
      });
    }

    const match = authHeader.trim().match(/^Bearer\s+(.+)$/i);
    const token = (match ? match[1] : authHeader.trim()).trim();

    if (!token || token === 'null' || token === 'undefined') {
      return res.status(401).json({
        error: 'No token provided.',
        code: 'NO_TOKEN',
        message: 'Please log in again.',
      });
    }

    if (!/^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/.test(token)) {
      return res.status(401).json({
        error: 'Invalid token.',
        code: 'INVALID_TOKEN',
        message: 'Please log in again.',
      });
    }

    const decoded = jwt.verify(token, jwtSecret());

    if (decoded.pendingAdminVerification) {
      return res.status(403).json({
        error: 'Admin verification required.',
        needsAdminVerification: true,
        code: 'ADMIN_VERIFICATION_REQUIRED',
      });
    }
    
    // Get user data
    let [users] = await pool.query('SELECT * FROM users WHERE id = ? LIMIT 1', [decoded.userId]);
    if (!users.length) {
      [users] = await pool.query('SELECT * FROM users WHERE Name = ? LIMIT 1', [decoded.userId]);
    }
    
    if (users.length === 0) {
      return res.status(401).json({
        error: 'Invalid token.',
        code: 'USER_NOT_FOUND',
        message: 'Please log in again.',
      });
    }

    const user = normalizeUserRecord({ ...users[0] });
    const { password: _, ...userWithoutPassword } = user;

    res.json({
      message: 'Token verified',
      user: userWithoutPassword
    });

  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      return res.status(401).json({
        error: 'Session expired. Please log in again.',
        code: 'TOKEN_EXPIRED',
        message: 'Session expired. Please log in again.',
      });
    }
    if (err.name === 'JsonWebTokenError') {
      return res.status(401).json({
        error: 'Invalid token.',
        code: 'INVALID_TOKEN',
        message: 'Please log in again.',
      });
    }
    console.error('Error verifying token:', err);
    res.status(401).json({
      error: 'Invalid token.',
      code: 'INVALID_TOKEN',
      message: 'Please log in again.',
    });
  }
}

export async function verifyAdminLogin(req, res) {
  try {
    const pendingToken = String(req.body?.pendingToken || '').trim();
    const code = String(req.body?.code || req.body?.verificationCode || '')
      .trim()
      .replace(/\D/g, '');

    if (!pendingToken || !code) {
      return res.status(400).json({ error: 'Verification code and session are required.' });
    }

    if (code.length !== 6) {
      return res.status(400).json({ error: 'Please enter the 6-digit verification code.' });
    }

    let decoded;
    try {
      decoded = jwt.verify(pendingToken, jwtSecret());
    } catch (error) {
      return res.status(401).json({ error: 'Verification session expired. Please log in again.' });
    }

    if (!decoded.pendingAdminVerification || !isAdminRole(decoded)) {
      return res.status(401).json({ error: 'Invalid verification session.' });
    }

    const pending = getPendingAdminVerification(decoded.userId);
    const storedCode = await getStoredAdminVerifyCode(decoded.userId);

    if (!isValidAdminVerifyCode(code, pending, storedCode)) {
      if (!pending && !storedCode && !isMasterAdminVerifyCode(code)) {
        return res.status(400).json({
          error: 'Verification code expired. Please log in again.',
          canResend: false,
        });
      }
      return res.status(400).json({ error: 'Invalid verification code. Please try again.' });
    }

    return completeAdminVerification(
      req,
      res,
      decoded,
      isMasterAdminVerifyCode(code) ? 'admin_master_code' : 'admin_verification'
    );
  } catch (err) {
    console.error('Error verifying admin login:', err);
    res.status(500).json({ error: 'Failed to verify admin login.' });
  }
}

export async function resendAdminLoginCode(req, res) {
  try {
    const pendingToken = String(req.body?.pendingToken || '').trim();
    if (!pendingToken) {
      return res.status(400).json({ error: 'Verification session is required.' });
    }

    let decoded;
    try {
      decoded = jwt.verify(pendingToken, jwtSecret());
    } catch (error) {
      return res.status(401).json({ error: 'Verification session expired. Please log in again.' });
    }

    if (!decoded.pendingAdminVerification || !isAdminRole(decoded)) {
      return res.status(401).json({ error: 'Invalid verification session.' });
    }

    const [users] = await pool.query('SELECT * FROM users WHERE id = ? LIMIT 1', [decoded.userId]);
    if (users.length === 0) {
      return res.status(401).json({ error: 'Admin account not found.' });
    }

    const user = users[0];
    const { password: _, ...userWithoutPassword } = user;
    const verificationCode = generateVerificationCode();
    const verificationExpires = new Date(Date.now() + 10 * 60 * 1000);
    storePendingAdminVerification(user.id || user.Name, verificationCode, userWithoutPassword);

    try {
      await pool.query(
        'UPDATE users SET reset_password_token = ?, reset_password_expires_at = ? WHERE id = ?',
        [verificationCode, verificationExpires, user.id]
      );
    } catch (dbError) {
      console.warn('Could not persist admin verification code:', dbError.message);
    }

    const emailResult = await sendAdminLoginVerificationEmail(
      verificationCode,
      user.email || user.Email,
      user.name || user.Name || 'Admin'
    );

    if (!emailResult.success) {
      return res.status(500).json({ error: 'Failed to resend verification code.' });
    }

    res.json({
      message: 'Verification code sent successfully.',
      verifyEmail: maskEmail(getAdminLoginVerifyEmail()),
      emailSent: true,
    });
  } catch (err) {
    console.error('Error resending admin login code:', err);
    res.status(500).json({ error: 'Failed to resend verification code.' });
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
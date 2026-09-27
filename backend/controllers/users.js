import { pool } from '../index.js';
import { generateVerificationCode, sendVerificationEmail } from '../services/emailService.js';
import { normalizeUserRecord } from '../utils/authUser.js';
import { getJwtSecret } from '../loadEnv.js';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';

function extractBearerToken(req) {
  const header = req.headers.authorization;
  if (!header || typeof header !== 'string') return null;

  const trimmed = header.trim();
  if (!trimmed) return null;

  const match = trimmed.match(/^Bearer\s+(.+)$/i);
  const token = (match ? match[1] : trimmed).trim();

  if (!token || token === 'null' || token === 'undefined') return null;

  // JWT must be three base64url segments
  if (!/^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/.test(token)) {
    return null;
  }

  return token;
}

// Authentication middleware
export const authenticateToken = async (req, res, next) => {
  try {
    const token = extractBearerToken(req);

    if (!token) {
      return res.status(401).json({
        success: false,
        error: 'No token provided.',
        message: 'Authentication required. Please log in again.',
      });
    }

    let decoded;
    try {
      decoded = jwt.verify(token, getJwtSecret());
    } catch (jwtError) {
      if (jwtError.name !== 'TokenExpiredError') {
        console.warn('JWT verification failed:', jwtError.name);
      }
      return res.status(401).json({
        success: false,
        error: 'Invalid or expired token.',
        message: 'Your session has expired. Please log in again.',
      });
    }
    
    if (!decoded || !decoded.userId) {
      return res.status(401).json({ 
        success: false,
        error: 'Invalid token format.',
        message: 'Authentication failed. Please log in again.'
      });
    }

    // Get user data - handle both possible column name variations
    let [users] = await pool.query('SELECT * FROM users WHERE id = ?', [decoded.userId]);
    
    // If no user found with 'id', try with 'Name' (case-sensitive database)
    if (users.length === 0) {
      [users] = await pool.query('SELECT * FROM users WHERE Name = ?', [decoded.userId]);
    }
    
    if (users.length === 0) {
      console.error(`User ID ${decoded.userId} from token does not exist in database`);
      return res.status(401).json({ 
        success: false,
        error: 'User account not found.',
        message: 'Your account was not found. Please log out and log in again.',
        errorCode: 'USER_NOT_FOUND'
      });
    }

    const user = normalizeUserRecord(users[0]);
    if (user.status === 'inactive' || user.status === 'deleted') {
      console.error(`User ID ${user.id} is inactive or deleted`);
      return res.status(401).json({ 
        success: false,
        error: 'Account is inactive.',
        message: 'Your account is inactive. Please contact support.',
        errorCode: 'USER_INACTIVE'
      });
    }

    req.user = user;
    next();

  } catch (err) {
    console.error('Authentication middleware error:', err);
    res.status(401).json({ 
      success: false,
      error: 'Authentication failed.',
      message: 'Invalid token. Please log in again.'
    });
  }
};

export async function createUser(req, res) {
  try {
    const { name, email, phone, password, role, status } = req.body;
    const profileImage = req.file ? req.file.filename : null;
    const normalizedEmail = String(email || '').trim().toLowerCase();
    
    // Validation
    if (!name || !normalizedEmail || !password) {
      return res.status(400).json({ 
        error: 'Name, email, and password are required fields.' 
      });
    }

    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(normalizedEmail)) {
      return res.status(400).json({ 
        error: 'Please provide a valid email address.' 
      });
    }

    // Check if email already exists
    const [existingUsers] = await pool.query(
      'SELECT id, email_verified FROM users WHERE LOWER(email) = ?',
      [normalizedEmail]
    );

    if (existingUsers.length > 0) {
      if (!existingUsers[0].email_verified) {
        return res.status(409).json({
          error: 'An account with this email already exists but is not verified. Please sign in to continue verification.',
          needsVerification: true,
          email: normalizedEmail,
        });
      }
      return res.status(409).json({ 
        error: 'Email already exists. Please use a different email address.' 
      });
    }

    // Admin-created accounts skip email verification; public signups must verify
    let createdByAdmin = false;
    try {
      const token = extractBearerToken(req);
      if (token) {
        const decoded = jwt.verify(token, getJwtSecret());
        const adminId = decoded.userId || decoded.id;
        if (adminId) {
          const [admins] = await pool.query(
            'SELECT id, role FROM users WHERE id = ? LIMIT 1',
            [adminId]
          );
          const adminRole = String(admins[0]?.role || '').toLowerCase();
          createdByAdmin = adminRole === 'admin' || adminRole === 'staff';
        }
      }
    } catch {
      createdByAdmin = false;
    }

    const userRole = role || 'user';
    const userStatus = status || 'active';

    if (createdByAdmin) {
      const [result] = await pool.query(
        `INSERT INTO users
          (name, email, phone, password, role, status, profile_image, verification_code, verification_code_expires_at, email_verified, email_verified_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, NULL, NULL, TRUE, NOW())`,
        [name.trim(), normalizedEmail, phone || null, password, userRole, userStatus, profileImage]
      );

      const [newUser] = await pool.query(
        'SELECT id, name, email, phone, role, status, profile_image, email_verified, created_at, updated_at FROM users WHERE id = ?',
        [result.insertId]
      );

      return res.status(201).json({
        message: 'User created successfully. They can log in immediately without email verification.',
        user: newUser[0],
        emailSent: false,
        needsVerification: false,
      });
    }

    // Public storefront signup — require email verification
    const verificationCode = generateVerificationCode();
    const verificationExpires = new Date(Date.now() + 10 * 60 * 1000);

    const [result] = await pool.query(
      `INSERT INTO users
        (name, email, phone, password, role, status, profile_image, verification_code, verification_code_expires_at, email_verified, email_verified_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, FALSE, NULL)`,
      [
        name.trim(),
        normalizedEmail,
        phone || null,
        password,
        'user',
        userStatus,
        profileImage,
        verificationCode,
        verificationExpires,
      ]
    );

    const emailResult = await sendVerificationEmail(normalizedEmail, verificationCode, name.trim());
    if (!emailResult.success) {
      console.error('Failed to send verification email:', emailResult.error);
    }

    const [newUser] = await pool.query(
      'SELECT id, name, email, phone, role, status, profile_image, email_verified, created_at, updated_at FROM users WHERE id = ?',
      [result.insertId]
    );

    res.status(201).json({
      message: emailResult.success
        ? 'Account created. Please check your email for the verification code.'
        : 'Account created, but we could not send the verification email. Use Resend on the verification page.',
      user: newUser[0],
      emailSent: Boolean(emailResult.success),
      needsVerification: true,
    });

  } catch (err) {
    console.error('Error creating user:', err);
    res.status(500).json({ error: 'Failed to create user.' });
  }
}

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
          email_verified: true,
        },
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

export async function getUsers(req, res) {
  try {
    const [rows] = await pool.query(`
      SELECT 
        u.id, 
        u.name, 
        u.email, 
        u.phone, 
        u.role, 
        u.status, 
        u.profile_image, 
        u.email_verified, 
        u.created_at, 
        u.updated_at,
        lh.last_login
      FROM users u
      LEFT JOIN (
        SELECT 
          user_id,
          MAX(login_time) as last_login
        FROM login_history 
        WHERE success = true
        GROUP BY user_id
      ) lh ON u.id = lh.user_id
      ORDER BY u.created_at DESC
    `);
    
    res.json({
      message: 'Users retrieved successfully',
      count: rows.length,
      users: rows
    });
  } catch (err) {
    console.error('Error fetching users:', err);
    res.status(500).json({ error: 'Failed to fetch users.' });
  }
}

export async function getUsersLastLogin(req, res) {
  try {
    const [rows] = await pool.query(`
      SELECT 
        u.id,
        u.name,
        u.email,
        lh.last_login,
        lh.login_count,
        lh.last_ip_address,
        lh.last_user_agent
      FROM users u
      LEFT JOIN (
        SELECT 
          user_id,
          MAX(login_time) as last_login,
          COUNT(*) as login_count,
          (SELECT ip_address FROM login_history lh2 
           WHERE lh2.user_id = lh.user_id AND lh2.success = true 
           ORDER BY lh2.login_time DESC LIMIT 1) as last_ip_address,
          (SELECT user_agent FROM login_history lh3 
           WHERE lh3.user_id = lh.user_id AND lh3.success = true 
           ORDER BY lh3.login_time DESC LIMIT 1) as last_user_agent
        FROM login_history lh
        WHERE success = true
        GROUP BY user_id
      ) lh ON u.id = lh.user_id
      ORDER BY lh.last_login DESC
    `);
    
    res.json({
      message: 'Users last login data retrieved successfully',
      count: rows.length,
      users: rows
    });
  } catch (err) {
    console.error('Error fetching users last login data:', err);
    res.status(500).json({ error: 'Failed to fetch users last login data.' });
  }
}

export async function getUserById(req, res) {
  try {
    const { id } = req.params;
    
    const [rows] = await pool.query(
      'SELECT id, name, email, phone, role, status, profile_image, email_verified, created_at, updated_at FROM users WHERE id = ?',
      [id]
    );
    
    if (rows.length === 0) {
      return res.status(404).json({ error: 'User not found.' });
    }
    
    res.json({
      message: 'User retrieved successfully',
      user: rows[0]
    });
  } catch (err) {
    console.error('Error fetching user by ID:', err);
    res.status(500).json({ error: 'Failed to fetch user.' });
  }
}

export async function updateUser(req, res) {
  try {
    const { id } = req.params;
    const { name, email, phone, password, role, status } = req.body;
    let profileImage = null;
    
    if (req.file) {
      profileImage = req.file.filename;
    }

    // Check if user exists
    const [existingUser] = await pool.query(
      'SELECT * FROM users WHERE id = ?',
      [id]
    );

    if (existingUser.length === 0) {
      return res.status(404).json({ error: 'User not found.' });
    }

    // Validate email format if updating
    if (email) {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(email)) {
        return res.status(400).json({ 
          error: 'Please provide a valid email address.' 
        });
      }

      // Check if email already exists for other users
      const [emailCheck] = await pool.query(
        'SELECT id FROM users WHERE email = ? AND id != ?',
        [email, id]
      );

      if (emailCheck.length > 0) {
        return res.status(409).json({ 
          error: 'Email already exists. Please use a different email address.' 
        });
      }
    }

    // Build update query dynamically
    let fields = [];
    let values = [];
    
    if (profileImage) { fields.push('profile_image = ?'); values.push(profileImage); }
    if (name) { fields.push('name = ?'); values.push(name); }
    if (email) { fields.push('email = ?'); values.push(email); }
    if (phone !== undefined) { fields.push('phone = ?'); values.push(phone); }
    if (role) { fields.push('role = ?'); values.push(role); }
    if (status) { fields.push('status = ?'); values.push(status); }
    if (password) { fields.push('password = ?'); values.push(password); }

    if (fields.length === 0) {
      return res.status(400).json({ error: 'No fields to update.' });
    }

    values.push(id);
    const [result] = await pool.query(
      `UPDATE users SET ${fields.join(', ')} WHERE id = ?`,
      values
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'User not found.' });
    }

    // Get the updated user
    const [updatedUser] = await pool.query(
      'SELECT id, name, email, phone, role, status, profile_image, email_verified, created_at, updated_at FROM users WHERE id = ?',
      [id]
    );

    res.json({
      message: 'User updated successfully',
      user: updatedUser[0]
    });

  } catch (err) {
    console.error('Error updating user:', err);
    res.status(500).json({ error: 'Failed to update user.' });
  }
}

export async function deleteUser(req, res) {
  try {
    const { id } = req.params;
    
    // Check if user exists
    const [existingUser] = await pool.query(
      'SELECT * FROM users WHERE id = ?',
      [id]
    );

    if (existingUser.length === 0) {
      return res.status(404).json({ error: 'User not found.' });
    }

    // Delete user
    const [result] = await pool.query('DELETE FROM users WHERE id = ?', [id]);

    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'User not found.' });
    }

    res.json({
      message: 'User deleted successfully',
      deletedUser: {
        id: existingUser[0].id,
        name: existingUser[0].name,
        email: existingUser[0].email,
        phone: existingUser[0].phone,
        role: existingUser[0].role,
        status: existingUser[0].status,
        profile_image: existingUser[0].profile_image
      }
    });

  } catch (err) {
    console.error('Error deleting user:', err);
    res.status(500).json({ error: 'Failed to delete user.' });
  }
}

// Search users by various criteria
export async function searchUsers(req, res) {
  try {
    const { q, role, status, email_verified } = req.query;
    
    let query = 'SELECT id, name, email, phone, role, status, profile_image, email_verified, created_at, updated_at FROM users WHERE 1=1';
    let values = [];

    if (q) {
      query += ' AND (name LIKE ? OR email LIKE ? OR phone LIKE ?)';
      const searchTerm = `%${q}%`;
      values.push(searchTerm, searchTerm, searchTerm);
    }

    if (role) {
      query += ' AND role = ?';
      values.push(role);
    }

    if (status) {
      query += ' AND status = ?';
      values.push(status);
    }

    if (email_verified !== undefined) {
      query += ' AND email_verified = ?';
      values.push(email_verified === 'true');
    }

    query += ' ORDER BY created_at DESC';

    const [rows] = await pool.query(query, values);

    res.json({
      message: 'Search completed successfully',
      filters: { q, role, status, email_verified },
      count: rows.length,
      users: rows
    });

  } catch (err) {
    console.error('Error searching users:', err);
    res.status(500).json({ error: 'Failed to search users.' });
  }
}

// Get users by role
export async function getUsersByRole(req, res) {
  try {
    const { role } = req.params;
    
    const [rows] = await pool.query(
      'SELECT id, name, email, phone, role, status, profile_image, email_verified, created_at, updated_at FROM users WHERE role = ? ORDER BY created_at DESC',
      [role]
    );

    res.json({
      message: 'Users retrieved by role successfully',
      role,
      count: rows.length,
      users: rows
    });

  } catch (err) {
    console.error('Error fetching users by role:', err);
    res.status(500).json({ error: 'Failed to fetch users by role.' });
  }
}

// Get user statistics
export async function getUserStats(req, res) {
  try {
    // Total users
    const [totalResult] = await pool.query('SELECT COUNT(*) as total FROM users');
    
    // Verified users
    const [verifiedResult] = await pool.query('SELECT COUNT(*) as verified FROM users WHERE email_verified = TRUE');
    
    // Unverified users
    const [unverifiedResult] = await pool.query('SELECT COUNT(*) as unverified FROM users WHERE email_verified = FALSE');
    
    // Users by role
    const [roleResult] = await pool.query(
      'SELECT role, COUNT(*) as count FROM users GROUP BY role ORDER BY count DESC'
    );

    // Users by status
    const [statusResult] = await pool.query(
      'SELECT status, COUNT(*) as count FROM users GROUP BY status ORDER BY count DESC'
    );

    // Recent users (last 7 days)
    const [recentResult] = await pool.query(
      'SELECT COUNT(*) as recent FROM users WHERE created_at >= DATE_SUB(NOW(), INTERVAL 7 DAY)'
    );

    // Users with profile images
    const [profileImageResult] = await pool.query(
      'SELECT COUNT(*) as with_profile FROM users WHERE profile_image IS NOT NULL'
    );

    res.json({
      message: 'User statistics retrieved successfully',
      stats: {
        total: totalResult[0].total,
        verified: verifiedResult[0].verified,
        unverified: unverifiedResult[0].unverified,
        recent: recentResult[0].recent,
        withProfileImage: profileImageResult[0].with_profile,
        byRole: roleResult,
        byStatus: statusResult
      }
    });

  } catch (err) {
    console.error('Error fetching user statistics:', err);
    res.status(500).json({ error: 'Failed to fetch user statistics.' });
  }
}

// Change password
export async function changePassword(req, res) {
  try {
    const { currentPassword, newPassword } = req.body;
    const userId = req.user?.id; // Get user ID from JWT token
    
    console.log('Change password request:', { 
      userId, 
      userFromToken: req.user,
      hasUser: !!req.user,
      body: req.body 
    });

    if (!userId) {
      return res.status(401).json({ error: 'Authentication required.' });
    }

    if (!currentPassword || !newPassword) {
      return res.status(400).json({ 
        error: 'Current password and new password are required.' 
      });
    }

    // Validate new password length
    if (newPassword.length < 6) {
      return res.status(400).json({ 
        error: 'New password must be at least 6 characters long.' 
      });
    }

    // Get current user with password - handle both possible column name variations
    let [users] = await pool.query(
      'SELECT id, Name, password FROM users WHERE id = ?',
      [userId]
    );
    
    // If no user found with 'id', try with 'Name'
    if (users.length === 0) {
      [users] = await pool.query(
        'SELECT id, Name, password FROM users WHERE Name = ?',
        [userId]
      );
    }
    
    if (users.length === 0) {
      return res.status(404).json({ error: 'User not found.' });
    }

    const user = users[0];
    
    // Normalize the user ID field
    const actualUserId = user.id || user.Name;
    
    console.log('User found for password change:', { 
      userId: actualUserId,
      hasPassword: !!user.password,
      passwordLength: user.password ? user.password.length : 0
    });

    // Verify current password - handle both plain text and hashed passwords
    let isCurrentPasswordValid = false;
    
    // First try to compare as plain text (for existing users)
    if (currentPassword === user.password) {
      isCurrentPasswordValid = true;
    } else {
      // Try to compare as hashed password (for new users)
      try {
        isCurrentPasswordValid = await bcrypt.compare(currentPassword, user.password);
      } catch (bcryptError) {
        console.log('Password is not hashed, treating as plain text');
        isCurrentPasswordValid = false;
      }
    }
    
    if (!isCurrentPasswordValid) {
      return res.status(400).json({ error: 'Current password is incorrect.' });
    }

    // Hash new password
    const saltRounds = 10;
    const hashedNewPassword = await bcrypt.hash(newPassword, saltRounds);

    // Update password - handle both possible column name variations and missing updated_at column
    let updateQuery = 'UPDATE users SET password = ?';
    let updateValues = [hashedNewPassword];
    
    // Try to update updated_at if the column exists
    try {
      const [result] = await pool.query(
        'UPDATE users SET password = ?, updated_at = NOW() WHERE id = ? OR Name = ?',
        [hashedNewPassword, actualUserId, actualUserId]
      );
      
      if (result.affectedRows === 0) {
        // If that fails, try without updated_at
        const [result2] = await pool.query(
          'UPDATE users SET password = ? WHERE id = ? OR Name = ?',
          [hashedNewPassword, actualUserId, actualUserId]
        );
        
        if (result2.affectedRows === 0) {
          return res.status(404).json({ error: 'User not found.' });
        }
      }
    } catch (updateError) {
      console.log('Updated_at column not found, updating without it');
      // Try without updated_at column
      const [result] = await pool.query(
        'UPDATE users SET password = ? WHERE id = ? OR Name = ?',
        [hashedNewPassword, actualUserId, actualUserId]
      );
      
      if (result.affectedRows === 0) {
        return res.status(404).json({ error: 'User not found.' });
      }
    }

    res.json({
      message: 'Password changed successfully',
      success: true
    });

  } catch (err) {
    console.error('Error changing password:', err);
    res.status(500).json({ error: 'Failed to change password.' });
  }
}

// Delete account
export async function deleteAccount(req, res) {
  try {
    const userId = req.user?.id; // Get user ID from JWT token

    console.log('Delete account request:', {
      userId,
      userFromToken: req.user,
      hasUser: !!req.user
    });

    if (!userId) {
      return res.status(401).json({ error: 'Authentication required.' });
    }

    // Get user data to confirm deletion
    const [users] = await pool.query(
      'SELECT id, email, name, profile_image FROM users WHERE id = ?',
      [userId]
    );

    if (users.length === 0) {
      return res.status(404).json({ error: 'User not found.' });
    }

    const user = users[0];

    // Delete user's profile image if exists
    if (user.profile_image) {
      try {
        const fs = await import('fs');
        const path = await import('path');
        const profileImagePath = path.join(process.cwd(), 'profileImage', user.profile_image);
        
        if (fs.existsSync(profileImagePath)) {
          fs.unlinkSync(profileImagePath);
          console.log('Profile image deleted:', user.profile_image);
        }
      } catch (fsError) {
        console.log('Could not delete profile image:', fsError.message);
      }
    }

    // Delete user from database
    const [result] = await pool.query(
      'DELETE FROM users WHERE id = ?',
      [userId]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'User not found.' });
    }

    console.log('Account deleted successfully:', {
      userId,
      email: user.email,
      name: user.name
    });

    res.json({
      message: 'Account deleted successfully',
      success: true
    });

  } catch (err) {
    console.error('Error deleting account:', err);
    res.status(500).json({ error: 'Failed to delete account.' });
  }
}

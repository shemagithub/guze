import { pool } from '../index.js';
import { sendSubscriptionConfirmationEmail } from '../services/emailService.js';

// Subscribe to newsletter
export async function subscribeToNewsletter(req, res) {
  try {
    const { email } = req.body;
    const ipAddress = req.ip || req.connection.remoteAddress;
    const userAgent = req.headers['user-agent'];

    // Validate email
    if (!email) {
      return res.status(400).json({
        success: false,
        message: 'Email address is required'
      });
    }

    // Basic email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a valid email address'
      });
    }

    // Check if email already exists
    const [existingSubscriptions] = await pool.query(
      'SELECT * FROM subscriptions WHERE email = ?',
      [email]
    );

    if (existingSubscriptions.length > 0) {
      const existing = existingSubscriptions[0];
      
      // If already active, return success without sending another email
      if (existing.status === 'active') {
        return res.status(200).json({
          success: true,
          message: 'You are already subscribed to our newsletter!',
          alreadySubscribed: true
        });
      }
      
      // If unsubscribed, reactivate
      if (existing.status === 'unsubscribed') {
        await pool.query(
          'UPDATE subscriptions SET status = ?, subscribed_at = CURRENT_TIMESTAMP, unsubscribed_at = NULL, ip_address = ?, user_agent = ?, updated_at = CURRENT_TIMESTAMP WHERE email = ?',
          ['active', ipAddress, userAgent, email]
        );
        
        // Send welcome back email
        const emailResult = await sendSubscriptionConfirmationEmail(email);
        
        return res.status(200).json({
          success: true,
          message: 'Welcome back! You have been resubscribed to our newsletter.',
          emailSent: emailResult.success
        });
      }
    }

    // Create new subscription
    await pool.query(
      'INSERT INTO subscriptions (email, status, ip_address, user_agent, source) VALUES (?, ?, ?, ?, ?)',
      [email, 'active', ipAddress, userAgent, 'website']
    );

    // Send confirmation email
    const emailResult = await sendSubscriptionConfirmationEmail(email);

    return res.status(201).json({
      success: true,
      message: 'Successfully subscribed to our newsletter! Please check your email for confirmation.',
      emailSent: emailResult.success
    });

  } catch (error) {
    console.error('Subscription error:', error);
    
    // Handle duplicate email error
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(200).json({
        success: true,
        message: 'You are already subscribed to our newsletter!',
        alreadySubscribed: true
      });
    }

    return res.status(500).json({
      success: false,
      message: 'Failed to subscribe to newsletter. Please try again later.',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
}

// Unsubscribe from newsletter
export async function unsubscribeFromNewsletter(req, res) {
  try {
    const { email } = req.body;

    if (!email) {
      return res.status(400).json({
        success: false,
        message: 'Email address is required'
      });
    }

    // Check if email exists
    const [subscriptions] = await pool.query(
      'SELECT * FROM subscriptions WHERE email = ?',
      [email]
    );

    if (subscriptions.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Email address not found in our subscription list'
      });
    }

    // Update subscription status
    await pool.query(
      'UPDATE subscriptions SET status = ?, unsubscribed_at = CURRENT_TIMESTAMP, updated_at = CURRENT_TIMESTAMP WHERE email = ?',
      ['unsubscribed', email]
    );

    return res.status(200).json({
      success: true,
      message: 'You have been successfully unsubscribed from our newsletter.'
    });

  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Failed to unsubscribe. Please try again later.'
    });
  }
}

// Get all subscriptions (admin only)
export async function getAllSubscriptions(req, res) {
  try {
    const { page = 1, limit = 50, status = 'all' } = req.query;
    const offset = (page - 1) * limit;

    let query = 'SELECT * FROM subscriptions';
    let countQuery = 'SELECT COUNT(*) as total FROM subscriptions';
    const params = [];

    if (status !== 'all') {
      query += ' WHERE status = ?';
      countQuery += ' WHERE status = ?';
      params.push(status);
    }

    query += ' ORDER BY subscribed_at DESC LIMIT ? OFFSET ?';
    params.push(parseInt(limit), parseInt(offset));

    const [subscriptions] = await pool.query(query, params);
    const [countResult] = await pool.query(countQuery, status !== 'all' ? [status] : []);
    const total = countResult[0].total;

    return res.status(200).json({
      success: true,
      data: subscriptions,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / limit)
      }
    });

  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Failed to fetch subscriptions'
    });
  }
}

// Get subscription statistics
export async function getSubscriptionStats(req, res) {
  try {
    const [stats] = await pool.query(`
      SELECT 
        COUNT(*) as total_subscriptions,
        SUM(CASE WHEN status = 'active' THEN 1 ELSE 0 END) as active_subscriptions,
        SUM(CASE WHEN status = 'unsubscribed' THEN 1 ELSE 0 END) as unsubscribed_count,
        SUM(CASE WHEN status = 'pending' THEN 1 ELSE 0 END) as pending_count,
        SUM(CASE WHEN DATE(subscribed_at) = CURDATE() THEN 1 ELSE 0 END) as today_subscriptions,
        SUM(CASE WHEN DATE(subscribed_at) >= DATE_SUB(CURDATE(), INTERVAL 7 DAY) THEN 1 ELSE 0 END) as week_subscriptions,
        SUM(CASE WHEN DATE(subscribed_at) >= DATE_SUB(CURDATE(), INTERVAL 30 DAY) THEN 1 ELSE 0 END) as month_subscriptions
      FROM subscriptions
    `);

    return res.status(200).json({
      success: true,
      data: stats[0]
    });

  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Failed to fetch subscription statistics'
    });
  }
}

// Delete subscription (admin only)
export async function deleteSubscription(req, res) {
  try {
    const { id } = req.params;

    const [result] = await pool.query(
      'DELETE FROM subscriptions WHERE id = ?',
      [id]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({
        success: false,
        message: 'Subscription not found'
      });
    }

    return res.status(200).json({
      success: true,
      message: 'Subscription deleted successfully'
    });

  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Failed to delete subscription'
    });
  }
}

// Update subscription status (admin only)
export async function updateSubscriptionStatus(req, res) {
  try {
    const { id } = req.params;
    const { status } = req.body;

    if (!['active', 'unsubscribed', 'pending'].includes(status)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid status. Must be active, unsubscribed, or pending'
      });
    }

    const updateFields = ['status = ?', 'updated_at = CURRENT_TIMESTAMP'];
    const params = [status];

    if (status === 'unsubscribed') {
      updateFields.push('unsubscribed_at = CURRENT_TIMESTAMP');
    } else if (status === 'active') {
      updateFields.push('unsubscribed_at = NULL');
    }

    const [result] = await pool.query(
      `UPDATE subscriptions SET ${updateFields.join(', ')} WHERE id = ?`,
      [...params, id]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({
        success: false,
        message: 'Subscription not found'
      });
    }

    return res.status(200).json({
      success: true,
      message: 'Subscription status updated successfully'
    });

  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Failed to update subscription status'
    });
  }
}

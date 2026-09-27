import { pool } from '../index.js';
import { sendReturnRequestAdminNotification } from '../services/emailService.js';
import {
  notifyReturnStatusChange,
  notifyReturnSubmitted,
} from '../services/notificationService.js';

const ensureReturnsTableSQL = `
CREATE TABLE IF NOT EXISTS order_returns (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id INT UNSIGNED NOT NULL,
  order_id INT UNSIGNED NOT NULL,
  order_item_id INT UNSIGNED NULL,
  reason VARCHAR(255) NOT NULL,
  details TEXT NULL,
  status VARCHAR(32) NOT NULL DEFAULT 'requested',
  admin_notes TEXT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_returns_user_id (user_id),
  KEY idx_returns_order_id (order_id),
  KEY idx_returns_status (status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;`;

async function ensureReturnsTable() {
  await pool.query(ensureReturnsTableSQL);
}

async function ensureReturnsSchema() {
  // Add missing columns if table was created earlier without them
  try {
    await pool.query('ALTER TABLE order_returns ADD COLUMN admin_notes TEXT NULL');
  } catch (err) {
    // ER_DUP_FIELDNAME means column already exists; ignore
    if (!(err && (err.code === 'ER_DUP_FIELDNAME' || err.errno === 1060))) {
      // Ignore other errors silently to avoid breaking flow
    }
  }
}

export const createReturnRequest = async (req, res) => {
  try {
    const userId = req.user?.id;
    if (!userId) return res.status(401).json({ success: false, error: 'Unauthorized' });
    const { order_id, order_item_id = null, reason, details = null } = req.body || {};
    if (!order_id || !reason) {
      return res.status(400).json({ success: false, error: 'order_id and reason are required' });
    }
    try {
      await ensureReturnsTable();
      await ensureReturnsSchema();
    } catch {}
    const [result] = await pool.query(
      'INSERT INTO order_returns (user_id, order_id, order_item_id, reason, details, status) VALUES (?, ?, ?, ?, ?, ?)',
      [userId, order_id, order_item_id, reason, details, 'requested']
    );
    const [rows] = await pool.query('SELECT * FROM order_returns WHERE id = ?', [result.insertId]);
    const returnRequest = rows[0];

    pool.query(`
      SELECT u.name as user_name, u.email as user_email, o.order_number
      FROM users u
      LEFT JOIN orders o ON o.id = ?
      WHERE u.id = ?
    `, [order_id, userId])
      .then(([userRows]) => {
        const userInfo = userRows[0] || {};
        return sendReturnRequestAdminNotification({
          ...returnRequest,
          user_name: userInfo.user_name,
          user_email: userInfo.user_email,
          order_number: userInfo.order_number
        });
      })
      .then((emailResult) => {
        if (emailResult.success) {
          console.log(`Admin return notification sent for return #${returnRequest.id}`);
        } else {
          console.error('Failed to send admin return notification:', emailResult.error);
        }
      })
      .catch((err) => console.error('Failed to send admin return notification:', err));

    notifyReturnSubmitted(userId, returnRequest).catch(() => {});

    return res.status(201).json({ success: true, returnRequest });
  } catch (error) {
    console.error('createReturnRequest error:', error);
    return res.status(500).json({ success: false, error: 'Failed to create return request' });
  }
};

export const listMyReturns = async (req, res) => {
  try {
    const userId = req.user?.id;
    if (!userId) return res.status(401).json({ success: false, error: 'Unauthorized' });
    try {
      await ensureReturnsTable();
      await ensureReturnsSchema();
    } catch {}
    const [rows] = await pool.query('SELECT * FROM order_returns WHERE user_id = ? ORDER BY created_at DESC', [userId]);
    return res.json({ success: true, items: rows });
  } catch (error) {
    console.error('listMyReturns error:', error);
    return res.status(500).json({ success: false, error: 'Failed to fetch returns' });
  }
};

export const listAllReturns = async (req, res) => {
  try {
    const { page = 1, pageSize = 10, status, search } = req.query;
    const offset = (page - 1) * pageSize;
    
    try {
      await ensureReturnsTable();
      await ensureReturnsSchema();
    } catch {}
    
    let whereClause = '1=1';
    let queryParams = [];
    
    if (status && status !== 'all') {
      whereClause += ' AND status = ?';
      queryParams.push(status);
    }
    
    if (search) {
      whereClause += ' AND (reason LIKE ? OR details LIKE ?)';
      queryParams.push(`%${search}%`, `%${search}%`);
    }
    
    // Get total count
    const [countResult] = await pool.query(`SELECT COUNT(*) as total FROM order_returns WHERE ${whereClause}`, queryParams);
    const total = countResult[0].total;
    
    // Get returns with user info
    const [rows] = await pool.query(`
      SELECT 
        r.*,
        u.name as user_name,
        u.email as user_email
      FROM order_returns r
      LEFT JOIN users u ON r.user_id = u.id
      WHERE ${whereClause}
      ORDER BY r.created_at DESC
      LIMIT ? OFFSET ?
    `, [...queryParams, parseInt(pageSize), offset]);
    
    return res.json({
      success: true,
      items: rows,
      pagination: {
        page: parseInt(page),
        pageSize: parseInt(pageSize),
        total,
        totalPages: Math.ceil(total / pageSize)
      }
    });
  } catch (error) {
    console.error('listAllReturns error:', error);
    return res.status(500).json({ success: false, error: 'Failed to fetch returns' });
  }
};

export const updateReturnStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status, admin_notes } = req.body;
    
    if (!status || !['requested', 'approved', 'denied', 'processing', 'completed'].includes(status)) {
      return res.status(400).json({ success: false, error: 'Invalid status' });
    }
    
    try {
      await ensureReturnsTable();
    } catch {}
    
    let result;
    try {
      [result] = await pool.query(
        'UPDATE order_returns SET status = ?, admin_notes = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
        [status, admin_notes || null, id]
      );
    } catch (err) {
      // If admin_notes column is missing for legacy tables, add it and retry once
      if (err && (err.code === 'ER_BAD_FIELD_ERROR' || err.errno === 1054)) {
        try {
          await ensureReturnsSchema();
          [result] = await pool.query(
            'UPDATE order_returns SET status = ?, admin_notes = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
            [status, admin_notes || null, id]
          );
        } catch (retryErr) {
          throw retryErr;
        }
      } else {
        throw err;
      }
    }
    
    if (result.affectedRows === 0) {
      return res.status(404).json({ success: false, error: 'Return request not found' });
    }
    
    const [rows] = await pool.query(`
      SELECT 
        r.*,
        u.name as user_name,
        u.email as user_email
      FROM order_returns r
      LEFT JOIN users u ON r.user_id = u.id
      WHERE r.id = ?
    `, [id]);

    const returnRequest = rows[0];
    if (returnRequest?.user_id) {
      notifyReturnStatusChange(returnRequest.user_id, returnRequest, status).catch(() => {});
    }

    return res.json({ success: true, returnRequest });
  } catch (error) {
    console.error('updateReturnStatus error:', error);
    return res.status(500).json({ success: false, error: 'Failed to update return status' });
  }
};

export const getReturnById = async (req, res) => {
  try {
    const { id } = req.params;
    
    try {
      await ensureReturnsTable();
    } catch {}
    
    const [rows] = await pool.query(`
      SELECT 
        r.*,
        u.name as user_name,
        u.email as user_email
      FROM order_returns r
      LEFT JOIN users u ON r.user_id = u.id
      WHERE r.id = ?
    `, [id]);
    
    if (rows.length === 0) {
      return res.status(404).json({ success: false, error: 'Return request not found' });
    }
    
    return res.json({ success: true, returnRequest: rows[0] });
  } catch (error) {
    console.error('getReturnById error:', error);
    return res.status(500).json({ success: false, error: 'Failed to fetch return request' });
  }
};



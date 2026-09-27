import { pool } from '../index.js';
import { authenticateToken } from './users.js';
import { resolveAuthUserId } from '../utils/authUser.js';

export async function listWishlist(req, res) {
  try {
    const userId = resolveAuthUserId(req.user);
    if (!userId) return res.status(401).json({ error: 'Authentication required.' });

    const [rows] = await pool.query(
      `SELECT w.product_id AS productId
       FROM wishlist w
       WHERE w.user_id = ?
       ORDER BY w.created_at DESC`,
      [userId]
    );

    res.json({ items: rows.map(r => r.productId) });
  } catch (err) {
    console.error('Error listing wishlist:', err);
    res.status(500).json({ error: 'Failed to list wishlist.' });
  }
}

export async function addToWishlist(req, res) {
  try {
    const userId = resolveAuthUserId(req.user);
    if (!userId) return res.status(401).json({ error: 'Authentication required.' });

    const { productId } = req.body || {};
    if (!productId) return res.status(400).json({ error: 'productId is required.' });

    await pool.query(
      `INSERT IGNORE INTO wishlist (user_id, product_id) VALUES (?, ?)`,
      [userId, productId]
    );

    res.status(201).json({ message: 'Added to wishlist', productId });
  } catch (err) {
    console.error('Error adding to wishlist:', err);
    res.status(500).json({ error: 'Failed to add to wishlist.' });
  }
}

export async function removeFromWishlist(req, res) {
  try {
    const userId = resolveAuthUserId(req.user);
    if (!userId) return res.status(401).json({ error: 'Authentication required.' });

    const { productId } = req.params;
    if (!productId) return res.status(400).json({ error: 'productId is required.' });

    const [result] = await pool.query(
      `DELETE FROM wishlist WHERE user_id = ? AND product_id = ?`,
      [userId, productId]
    );

    res.json({ message: 'Removed from wishlist', productId, affectedRows: result.affectedRows });
  } catch (err) {
    console.error('Error removing from wishlist:', err);
    res.status(500).json({ error: 'Failed to remove from wishlist.' });
  }
}

// Export authenticateToken for router usage (pattern parity with other routes)
export { authenticateToken };



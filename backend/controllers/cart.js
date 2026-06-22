import { pool } from '../index.js';

export async function listCart(req, res) {
  try {
    const userId = req.user?.id;
    if (!userId) return res.status(401).json({ error: 'Authentication required.' });

    const [rows] = await pool.query(
      `SELECT c.product_id AS productId, c.quantity, 
              p.title, p.price, p.frontimage, p.image1, p.image2, p.image3, p.image4
       FROM cart_items c
       JOIN products p ON p.id = c.product_id
       WHERE c.user_id = ?
       ORDER BY c.created_at DESC`,
      [userId]
    );

    res.json({ items: rows });
  } catch (err) {
    console.error('Error listing cart:', err);
    res.status(500).json({ error: 'Failed to list cart.' });
  }
}

export async function addToCart(req, res) {
  try {
    const userId = req.user?.id;
    if (!userId) return res.status(401).json({ error: 'Authentication required.' });

    const { productId, quantity } = req.body || {};
    if (!productId) return res.status(400).json({ error: 'productId is required.' });
    const qty = Math.max(1, parseInt(quantity || 1, 10));

    await pool.query(
      `INSERT INTO cart_items (user_id, product_id, quantity)
       VALUES (?, ?, ?)
       ON DUPLICATE KEY UPDATE quantity = quantity + VALUES(quantity)`,
      [userId, productId, qty]
    );

    res.status(201).json({ message: 'Added to cart', productId, quantity: qty });
  } catch (err) {
    console.error('Error adding to cart:', err);
    res.status(500).json({ error: 'Failed to add to cart.' });
  }
}

export async function updateCartItem(req, res) {
  try {
    const userId = req.user?.id;
    if (!userId) return res.status(401).json({ error: 'Authentication required.' });

    const { productId } = req.params;
    const { quantity } = req.body || {};
    if (!productId) return res.status(400).json({ error: 'productId is required.' });
    const qty = Math.max(0, parseInt(quantity ?? 0, 10));

    if (qty === 0) {
      const [result] = await pool.query(
        `DELETE FROM cart_items WHERE user_id = ? AND product_id = ?`,
        [userId, productId]
      );
      return res.json({ message: 'Removed from cart', productId, affectedRows: result.affectedRows });
    }

    const [result] = await pool.query(
      `UPDATE cart_items SET quantity = ? WHERE user_id = ? AND product_id = ?`,
      [qty, userId, productId]
    );
    res.json({ message: 'Cart updated', productId, quantity: qty, affectedRows: result.affectedRows });
  } catch (err) {
    console.error('Error updating cart item:', err);
    res.status(500).json({ error: 'Failed to update cart.' });
  }
}

export async function removeFromCart(req, res) {
  try {
    const userId = req.user?.id;
    if (!userId) return res.status(401).json({ error: 'Authentication required.' });

    const { productId } = req.params;
    if (!productId) return res.status(400).json({ error: 'productId is required.' });

    const [result] = await pool.query(
      `DELETE FROM cart_items WHERE user_id = ? AND product_id = ?`,
      [userId, productId]
    );

    res.json({ message: 'Removed from cart', productId, affectedRows: result.affectedRows });
  } catch (err) {
    console.error('Error removing from cart:', err);
    res.status(500).json({ error: 'Failed to remove from cart.' });
  }
}

// Clear entire cart for a user
export async function clearCart(req, res) {
  try {
    const userId = req.user?.id;
    if (!userId) return res.status(401).json({ error: 'Authentication required.' });

    const [result] = await pool.query(
      `DELETE FROM cart_items WHERE user_id = ?`,
      [userId]
    );

    res.json({ 
      message: 'Cart cleared successfully', 
      affectedRows: result.affectedRows 
    });
  } catch (err) {
    console.error('Error clearing cart:', err);
    res.status(500).json({ error: 'Failed to clear cart.' });
  }
}

// Clear cart by user ID (internal function for order creation)
export async function clearCartByUserId(userId) {
  try {
    if (!userId) return { success: false, error: 'User ID required' };

    const [result] = await pool.query(
      `DELETE FROM cart_items WHERE user_id = ?`,
      [userId]
    );

    return { 
      success: true, 
      affectedRows: result.affectedRows 
    };
  } catch (err) {
    console.error('Error clearing cart by user ID:', err);
    return { success: false, error: err.message };
  }
}



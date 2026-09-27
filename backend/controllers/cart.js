import { pool } from '../db.js';
import { resolveAuthUserId } from '../utils/authUser.js';
import { ensureCartReady, productExists, getProductTitleColumn } from '../services/cartService.js';

function cartSqlErrorResponse(res, err, fallbackMessage) {
  console.error(fallbackMessage, {
    message: err.message,
    code: err.code,
    errno: err.errno,
    sqlState: err.sqlState,
    sqlMessage: err.sqlMessage,
  });

  if (err.code === 'ER_NO_REFERENCED_ROW_2') {
    return res.status(400).json({ error: 'Product or user not found for cart.' });
  }
  if (err.code === 'ER_NO_SUCH_TABLE') {
    return res.status(503).json({
      error: 'Cart is temporarily unavailable. Please try again.',
      details: err.sqlMessage || err.message,
    });
  }

  // Surface DB details so production 500s are diagnosable after deploy.
  return res.status(500).json({
    error: fallbackMessage,
    details: err.sqlMessage || err.message,
    code: err.code || null,
  });
}

export async function listCart(req, res) {
  try {
    const userId = resolveAuthUserId(req.user);
    if (!userId) return res.status(401).json({ error: 'Authentication required.' });

    await ensureCartReady();

    const titleColumn = await getProductTitleColumn();

    // Keep SELECT simple: no COALESCE on optional timestamp columns.
    let rows;
    try {
      const [joined] = await pool.query(
        `SELECT c.product_id AS productId, c.quantity,
                p.\`${titleColumn}\` AS title,
                p.price, p.frontimage, p.image1, p.image2, p.image3, p.image4
         FROM cart_items c
         JOIN products p ON p.id = c.product_id
         WHERE c.user_id = ?
         ORDER BY c.id DESC`,
        [userId]
      );
      rows = joined;
    } catch (joinErr) {
      // Fallback if some product image columns are missing on older schemas.
      console.warn('cart join with images failed, retrying minimal select:', joinErr.message);
      const [minimal] = await pool.query(
        `SELECT c.product_id AS productId, c.quantity,
                p.\`${titleColumn}\` AS title,
                p.price
         FROM cart_items c
         JOIN products p ON p.id = c.product_id
         WHERE c.user_id = ?
         ORDER BY c.id DESC`,
        [userId]
      );
      rows = minimal.map((r) => ({
        ...r,
        frontimage: null,
        image1: null,
        image2: null,
        image3: null,
        image4: null,
      }));
    }

    res.json({ items: rows });
  } catch (err) {
    return cartSqlErrorResponse(res, err, 'Failed to list cart.');
  }
}

export async function addToCart(req, res) {
  try {
    const userId = resolveAuthUserId(req.user);
    if (!userId) return res.status(401).json({ error: 'Authentication required.' });

    const { productId, quantity } = req.body || {};
    if (productId == null || productId === '') {
      return res.status(400).json({ error: 'productId is required.' });
    }
    const qty = Math.max(1, parseInt(quantity || 1, 10) || 1);
    const pid = parseInt(productId, 10);
    if (!Number.isFinite(pid)) {
      return res.status(400).json({ error: 'productId must be a number.' });
    }

    await ensureCartReady();

    if (!(await productExists(pid))) {
      return res.status(400).json({ error: 'Product not found.' });
    }

    try {
      await pool.query(
        `INSERT INTO cart_items (user_id, product_id, quantity)
         VALUES (?, ?, ?)
         ON DUPLICATE KEY UPDATE quantity = quantity + VALUES(quantity)`,
        [userId, pid, qty]
      );
    } catch (insertErr) {
      // If unique key is missing, emulate upsert manually.
      if (insertErr.code === 'ER_DUP_ENTRY' || insertErr.code === 'ER_NO_REFERENCED_ROW_2') {
        throw insertErr;
      }
      const [existing] = await pool.query(
        'SELECT id, quantity FROM cart_items WHERE user_id = ? AND product_id = ? LIMIT 1',
        [userId, pid]
      );
      if (existing.length) {
        await pool.query('UPDATE cart_items SET quantity = quantity + ? WHERE id = ?', [
          qty,
          existing[0].id,
        ]);
      } else {
        await pool.query(
          'INSERT INTO cart_items (user_id, product_id, quantity) VALUES (?, ?, ?)',
          [userId, pid, qty]
        );
      }
    }

    res.status(201).json({ message: 'Added to cart', productId: pid, quantity: qty });
  } catch (err) {
    return cartSqlErrorResponse(res, err, 'Failed to add to cart.');
  }
}

export async function updateCartItem(req, res) {
  try {
    const userId = resolveAuthUserId(req.user);
    if (!userId) return res.status(401).json({ error: 'Authentication required.' });

    const { productId } = req.params;
    const { quantity } = req.body || {};
    if (!productId) return res.status(400).json({ error: 'productId is required.' });
    const qty = Math.max(0, parseInt(quantity ?? 0, 10));

    await ensureCartReady();

    if (qty === 0) {
      const [result] = await pool.query(
        'DELETE FROM cart_items WHERE user_id = ? AND product_id = ?',
        [userId, productId]
      );
      return res.json({ message: 'Removed from cart', productId, affectedRows: result.affectedRows });
    }

    const [result] = await pool.query(
      'UPDATE cart_items SET quantity = ? WHERE user_id = ? AND product_id = ?',
      [qty, userId, productId]
    );
    res.json({ message: 'Cart updated', productId, quantity: qty, affectedRows: result.affectedRows });
  } catch (err) {
    return cartSqlErrorResponse(res, err, 'Failed to update cart.');
  }
}

export async function removeFromCart(req, res) {
  try {
    const userId = resolveAuthUserId(req.user);
    if (!userId) return res.status(401).json({ error: 'Authentication required.' });

    const { productId } = req.params;
    if (!productId) return res.status(400).json({ error: 'productId is required.' });

    await ensureCartReady();

    const [result] = await pool.query(
      'DELETE FROM cart_items WHERE user_id = ? AND product_id = ?',
      [userId, productId]
    );

    res.json({ message: 'Removed from cart', productId, affectedRows: result.affectedRows });
  } catch (err) {
    return cartSqlErrorResponse(res, err, 'Failed to remove from cart.');
  }
}

export async function clearCart(req, res) {
  try {
    const userId = resolveAuthUserId(req.user);
    if (!userId) return res.status(401).json({ error: 'Authentication required.' });

    await ensureCartReady();

    const [result] = await pool.query('DELETE FROM cart_items WHERE user_id = ?', [userId]);

    res.json({
      message: 'Cart cleared successfully',
      affectedRows: result.affectedRows,
    });
  } catch (err) {
    return cartSqlErrorResponse(res, err, 'Failed to clear cart.');
  }
}

export async function clearCartByUserId(userId) {
  try {
    if (!userId) return { success: false, error: 'User ID required' };

    await ensureCartReady();

    const [result] = await pool.query('DELETE FROM cart_items WHERE user_id = ?', [userId]);

    return {
      success: true,
      affectedRows: result.affectedRows,
    };
  } catch (err) {
    console.error('Error clearing cart by user ID:', err);
    return { success: false, error: err.message };
  }
}

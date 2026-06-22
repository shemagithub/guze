import { pool } from '../index.js';

export const globalSearch = async (req, res) => {
  try {
    const q = (req.query.q || '').trim();
    if (!q) return res.json({ success: true, q, results: { users: [], products: [], orders: [], services: [] } });

    const term = `%${q}%`;

    const [users] = await pool.query(
      'SELECT id, name, email, phone, role, status, profile_image FROM users WHERE name LIKE ? OR email LIKE ? OR phone LIKE ? ORDER BY created_at DESC LIMIT 20',
      [term, term, term]
    );

    const [products] = await pool.query(
      'SELECT id, name, description, price, image FROM products WHERE name LIKE ? OR description LIKE ? ORDER BY created_at DESC LIMIT 20',
      [term, term]
    ).catch(() => [/* rows */[]]);

    const [orders] = await pool.query(
      'SELECT id, order_number, user_id, status, total_amount, created_at FROM orders WHERE order_number LIKE ? OR status LIKE ? ORDER BY created_at DESC LIMIT 20',
      [term, term]
    ).catch(() => [/* rows */[]]);

    const [services] = await pool.query(
      'SELECT id, title, description, image_url FROM services WHERE title LIKE ? OR description LIKE ? ORDER BY created_at DESC LIMIT 20',
      [term, term]
    ).catch(() => [/* rows */[]]);

    return res.json({ success: true, q, results: { users, products, orders, services } });
  } catch (error) {
    console.error('Global search error:', error);
    return res.status(500).json({ success: false, error: 'Search failed' });
  }
};



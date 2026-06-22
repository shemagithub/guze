import { pool } from '../index.js';
import { authenticateToken } from './users.js';

// List addresses for current user
export async function listAddresses(req, res) {
  try {
    const userId = req.user?.id;
    if (!userId) return res.status(401).json({ error: 'Authentication required.' });

    const [rows] = await pool.query(
      'SELECT id, first_name, last_name, email, phone, street_address, street_address2, country, province, zip_code, city, created_at, updated_at FROM addresses WHERE user_id = ? ORDER BY created_at DESC',
      [userId]
    );

    res.json({ addresses: rows });
  } catch (err) {
    console.error('Error listing addresses:', err);
    res.status(500).json({ error: 'Failed to list addresses.' });
  }
}

// Admin: List addresses by user id
export async function listAddressesByUserId(req, res) {
  try {
    const { id } = req.params;
    if (!id) return res.status(400).json({ error: 'User id is required.' });

    const [rows] = await pool.query(
      'SELECT id, first_name, last_name, email, phone, street_address, street_address2, country, province, zip_code, city, created_at, updated_at FROM addresses WHERE user_id = ? ORDER BY created_at DESC',
      [id]
    );

    res.json({ addresses: rows });
  } catch (err) {
    console.error('Error listing addresses by user id:', err);
    res.status(500).json({ error: 'Failed to list addresses.' });
  }
}

// Get single address by id (must belong to current user)
export async function getAddressById(req, res) {
  try {
    const userId = req.user?.id;
    const { id } = req.params;
    if (!userId) return res.status(401).json({ error: 'Authentication required.' });

    const [rows] = await pool.query(
      'SELECT id, first_name, last_name, email, phone, street_address, street_address2, country, province, zip_code, city, created_at, updated_at FROM addresses WHERE id = ? AND user_id = ?',
      [id, userId]
    );

    if (rows.length === 0) return res.status(404).json({ error: 'Address not found.' });
    res.json({ address: rows[0] });
  } catch (err) {
    console.error('Error getting address:', err);
    res.status(500).json({ error: 'Failed to get address.' });
  }
}

// Create address
export async function createAddress(req, res) {
  try {
    const userId = req.user?.id;
    if (!userId) return res.status(401).json({ error: 'Authentication required.' });

    const {
      first_name,
      last_name,
      email,
      phone,
      street_address,
      street_address2,
      country,
      province,
      zip_code,
      city
    } = req.body;

    if (!first_name || !last_name || !email || !phone || !street_address || !country || !province || !zip_code || !city) {
      return res.status(400).json({ error: 'Missing required fields.' });
    }

    const [result] = await pool.query(
      'INSERT INTO addresses (user_id, first_name, last_name, email, phone, street_address, street_address2, country, province, zip_code, city) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
      [userId, first_name, last_name, email, phone, street_address, street_address2 || null, country, province, zip_code, city]
    );

    const [rows] = await pool.query('SELECT * FROM addresses WHERE id = ?', [result.insertId]);
    res.status(201).json({ message: 'Address created successfully', address: rows[0] });
  } catch (err) {
    console.error('Error creating address:', err);
    res.status(500).json({ error: 'Failed to create address.' });
  }
}

// Update address (must belong to current user)
export async function updateAddress(req, res) {
  try {
    const userId = req.user?.id;
    const { id } = req.params;
    if (!userId) return res.status(401).json({ error: 'Authentication required.' });

    // Ensure address exists and belongs to user
    const [existing] = await pool.query('SELECT id FROM addresses WHERE id = ? AND user_id = ?', [id, userId]);
    if (existing.length === 0) return res.status(404).json({ error: 'Address not found.' });

    const fields = ['first_name','last_name','email','phone','street_address','street_address2','country','province','zip_code','city'];
    const updates = [];
    const values = [];
    for (const field of fields) {
      if (field in req.body) {
        updates.push(`${field} = ?`);
        values.push(req.body[field] === '' ? null : req.body[field]);
      }
    }
    if (updates.length === 0) return res.status(400).json({ error: 'No fields to update.' });

    values.push(id, userId);
    const sql = `UPDATE addresses SET ${updates.join(', ')}, updated_at = NOW() WHERE id = ? AND user_id = ?`;
    await pool.query(sql, values);

    const [rows] = await pool.query('SELECT * FROM addresses WHERE id = ? AND user_id = ?', [id, userId]);
    res.json({ message: 'Address updated successfully', address: rows[0] });
  } catch (err) {
    console.error('Error updating address:', err);
    res.status(500).json({ error: 'Failed to update address.' });
  }
}

// Delete address
export async function deleteAddress(req, res) {
  try {
    const userId = req.user?.id;
    const { id } = req.params;
    if (!userId) return res.status(401).json({ error: 'Authentication required.' });

    const [result] = await pool.query('DELETE FROM addresses WHERE id = ? AND user_id = ?', [id, userId]);
    if (result.affectedRows === 0) return res.status(404).json({ error: 'Address not found.' });

    res.json({ message: 'Address deleted successfully', success: true });
  } catch (err) {
    console.error('Error deleting address:', err);
    res.status(500).json({ error: 'Failed to delete address.' });
  }
}

export { authenticateToken };

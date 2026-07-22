import { pool } from '../db.js';
import {
  listDeliveryFees,
  resolveDeliveryFee,
} from '../services/deliveryFeeService.js';

export async function getDeliveryFeeQuote(req, res) {
  try {
    const { country, countryCode, subtotal = 0 } = req.query;
    const result = await resolveDeliveryFee({ country, countryCode, subtotal });
    return res.status(200).json({
      success: true,
      data: {
        fee: result.fee,
        matched: result.matched,
        tier: result.tier,
      },
    });
  } catch (error) {
    console.error('Error resolving delivery fee:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to calculate delivery fee',
    });
  }
}

export async function getActiveDeliveryFees(req, res) {
  try {
    const fees = await listDeliveryFees({ activeOnly: true });
    return res.status(200).json({ success: true, data: fees });
  } catch (error) {
    console.error('Error fetching delivery fees:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to fetch delivery fees',
    });
  }
}

export async function getAllDeliveryFees(req, res) {
  try {
    const fees = await listDeliveryFees();
    return res.status(200).json({ success: true, data: fees });
  } catch (error) {
    console.error('Error fetching delivery fees:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to fetch delivery fees',
    });
  }
}

export async function createDeliveryFee(req, res) {
  try {
    const {
      country_code,
      country_name,
      fee,
      min_order_amount = 0,
      free_shipping_min = null,
      is_active = true,
    } = req.body;

    if (!country_name || fee == null) {
      return res.status(400).json({
        success: false,
        message: 'country_name and fee are required',
      });
    }

    const [result] = await pool.query(
      `INSERT INTO delivery_fees
        (country_code, country_name, fee, min_order_amount, free_shipping_min, is_active)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [
        country_code ? String(country_code).trim().toUpperCase() : null,
        String(country_name).trim(),
        Number(fee),
        Number(min_order_amount) || 0,
        free_shipping_min != null && free_shipping_min !== '' ? Number(free_shipping_min) : null,
        Boolean(is_active),
      ]
    );

    const [rows] = await pool.query('SELECT * FROM delivery_fees WHERE id = ?', [result.insertId]);
    return res.status(201).json({ success: true, data: rows[0] });
  } catch (error) {
    console.error('Error creating delivery fee:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to create delivery fee',
    });
  }
}

export async function updateDeliveryFee(req, res) {
  try {
    const { id } = req.params;
    const {
      country_code,
      country_name,
      fee,
      min_order_amount,
      free_shipping_min,
      is_active,
    } = req.body;

    const [existing] = await pool.query('SELECT id FROM delivery_fees WHERE id = ?', [id]);
    if (existing.length === 0) {
      return res.status(404).json({ success: false, message: 'Delivery fee not found' });
    }

    await pool.query(
      `UPDATE delivery_fees SET
        country_code = ?,
        country_name = ?,
        fee = ?,
        min_order_amount = ?,
        free_shipping_min = ?,
        is_active = ?
       WHERE id = ?`,
      [
        country_code ? String(country_code).trim().toUpperCase() : null,
        String(country_name).trim(),
        Number(fee),
        Number(min_order_amount) || 0,
        free_shipping_min != null && free_shipping_min !== '' ? Number(free_shipping_min) : null,
        Boolean(is_active),
        id,
      ]
    );

    const [rows] = await pool.query('SELECT * FROM delivery_fees WHERE id = ?', [id]);
    return res.status(200).json({ success: true, data: rows[0] });
  } catch (error) {
    console.error('Error updating delivery fee:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to update delivery fee',
    });
  }
}

export async function deleteDeliveryFee(req, res) {
  try {
    const { id } = req.params;
    const [result] = await pool.query('DELETE FROM delivery_fees WHERE id = ?', [id]);
    if (result.affectedRows === 0) {
      return res.status(404).json({ success: false, message: 'Delivery fee not found' });
    }
    return res.status(200).json({ success: true, message: 'Delivery fee deleted' });
  } catch (error) {
    console.error('Error deleting delivery fee:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to delete delivery fee',
    });
  }
}

import { pool } from '../index.js';

// Get all coupons with optional filtering
export async function getAllCoupons(req, res) {
  try {
    const { 
      page = 1, 
      limit = 50, 
      status = 'all',
      search = '',
      type = 'all'
    } = req.query;
    
    const offset = (page - 1) * limit;
    
    let whereConditions = [];
    let params = [];
    
    // Search filter
    if (search) {
      whereConditions.push('(code LIKE ? OR name LIKE ?)');
      params.push(`%${search}%`, `%${search}%`);
    }
    
    // Status filter
    if (status === 'active') {
      whereConditions.push('is_active = ? AND end_date > CURDATE()');
      params.push(true);
    } else if (status === 'inactive') {
      whereConditions.push('is_active = ?');
      params.push(false);
    } else if (status === 'expired') {
      whereConditions.push('end_date <= CURDATE()');
    }
    
    // Type filter
    if (type !== 'all') {
      whereConditions.push('type = ?');
      params.push(type);
    }
    
    const whereClause = whereConditions.length > 0 ? `WHERE ${whereConditions.join(' AND ')}` : '';
    
    // Get coupons
    const query = `
      SELECT * FROM coupons 
      ${whereClause}
      ORDER BY created_at DESC 
      LIMIT ? OFFSET ?
    `;
    
    const [coupons] = await pool.query(query, [...params, parseInt(limit), parseInt(offset)]);
    
    // Get total count
    const countQuery = `SELECT COUNT(*) as total FROM coupons ${whereClause}`;
    const [countResult] = await pool.query(countQuery, params);
    const total = countResult[0].total;
    
    return res.status(200).json({
      success: true,
      data: coupons,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / limit)
      }
    });
    
  } catch (error) {
    console.error('Error fetching coupons:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to fetch coupons'
    });
  }
}

// Get coupon by ID
export async function getCouponById(req, res) {
  try {
    const { id } = req.params;
    
    const [coupons] = await pool.query(
      'SELECT * FROM coupons WHERE id = ?',
      [id]
    );
    
    if (coupons.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Coupon not found'
      });
    }
    
    return res.status(200).json({
      success: true,
      data: coupons[0]
    });
    
  } catch (error) {
    console.error('Error fetching coupon:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to fetch coupon'
    });
  }
}

// Create new coupon
export async function createCoupon(req, res) {
  try {
    const {
      code,
      name,
      description,
      type,
      value,
      minAmount,
      maxDiscount,
      usageLimit,
      startDate,
      endDate,
      isActive = true
    } = req.body;
    
    // Validation
    if (!code || !name || !type || !value || !startDate || !endDate) {
      return res.status(400).json({
        success: false,
        message: 'Missing required fields: code, name, type, value, startDate, endDate'
      });
    }
    
    if (type !== 'percentage' && type !== 'fixed') {
      return res.status(400).json({
        success: false,
        message: 'Type must be either "percentage" or "fixed"'
      });
    }
    
    if (value <= 0) {
      return res.status(400).json({
        success: false,
        message: 'Value must be greater than 0'
      });
    }
    
    if (new Date(startDate) >= new Date(endDate)) {
      return res.status(400).json({
        success: false,
        message: 'End date must be after start date'
      });
    }
    
    // Check if code already exists
    const [existingCoupons] = await pool.query(
      'SELECT id FROM coupons WHERE code = ?',
      [code.toUpperCase()]
    );
    
    if (existingCoupons.length > 0) {
      return res.status(400).json({
        success: false,
        message: 'Coupon code already exists'
      });
    }
    
    // Insert new coupon
    const [result] = await pool.query(
      `INSERT INTO coupons (
        code, name, description, type, value, min_amount, max_discount, 
        usage_limit, start_date, end_date, is_active
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        code.toUpperCase(),
        name,
        description || null,
        type,
        value,
        minAmount || 0,
        maxDiscount || null,
        usageLimit || null,
        startDate,
        endDate,
        isActive
      ]
    );
    
    // Get the created coupon
    const [newCoupon] = await pool.query(
      'SELECT * FROM coupons WHERE id = ?',
      [result.insertId]
    );
    
    return res.status(201).json({
      success: true,
      message: 'Coupon created successfully',
      data: newCoupon[0]
    });
    
  } catch (error) {
    console.error('Error creating coupon:', error);
    
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(400).json({
        success: false,
        message: 'Coupon code already exists'
      });
    }
    
    return res.status(500).json({
      success: false,
      message: 'Failed to create coupon'
    });
  }
}

// Update coupon
export async function updateCoupon(req, res) {
  try {
    const { id } = req.params;
    const {
      code,
      name,
      description,
      type,
      value,
      minAmount,
      maxDiscount,
      usageLimit,
      startDate,
      endDate,
      isActive
    } = req.body;
    
    // Check if coupon exists
    const [existingCoupons] = await pool.query(
      'SELECT * FROM coupons WHERE id = ?',
      [id]
    );
    
    if (existingCoupons.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Coupon not found'
      });
    }
    
    // Validation
    if (type && type !== 'percentage' && type !== 'fixed') {
      return res.status(400).json({
        success: false,
        message: 'Type must be either "percentage" or "fixed"'
      });
    }
    
    if (value && value <= 0) {
      return res.status(400).json({
        success: false,
        message: 'Value must be greater than 0'
      });
    }
    
    if (startDate && endDate && new Date(startDate) >= new Date(endDate)) {
      return res.status(400).json({
        success: false,
        message: 'End date must be after start date'
      });
    }
    
    // Check if code already exists (excluding current coupon)
    if (code) {
      const [duplicateCoupons] = await pool.query(
        'SELECT id FROM coupons WHERE code = ? AND id != ?',
        [code.toUpperCase(), id]
      );
      
      if (duplicateCoupons.length > 0) {
        return res.status(400).json({
          success: false,
          message: 'Coupon code already exists'
        });
      }
    }
    
    // Build update query dynamically
    const updateFields = [];
    const updateValues = [];
    
    if (code !== undefined) {
      updateFields.push('code = ?');
      updateValues.push(code.toUpperCase());
    }
    if (name !== undefined) {
      updateFields.push('name = ?');
      updateValues.push(name);
    }
    if (description !== undefined) {
      updateFields.push('description = ?');
      updateValues.push(description);
    }
    if (type !== undefined) {
      updateFields.push('type = ?');
      updateValues.push(type);
    }
    if (value !== undefined) {
      updateFields.push('value = ?');
      updateValues.push(value);
    }
    if (minAmount !== undefined) {
      updateFields.push('min_amount = ?');
      updateValues.push(minAmount);
    }
    if (maxDiscount !== undefined) {
      updateFields.push('max_discount = ?');
      updateValues.push(maxDiscount);
    }
    if (usageLimit !== undefined) {
      updateFields.push('usage_limit = ?');
      updateValues.push(usageLimit);
    }
    if (startDate !== undefined) {
      updateFields.push('start_date = ?');
      updateValues.push(startDate);
    }
    if (endDate !== undefined) {
      updateFields.push('end_date = ?');
      updateValues.push(endDate);
    }
    if (isActive !== undefined) {
      updateFields.push('is_active = ?');
      updateValues.push(isActive);
    }
    
    if (updateFields.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'No fields to update'
      });
    }
    
    updateFields.push('updated_at = CURRENT_TIMESTAMP');
    updateValues.push(id);
    
    const [result] = await pool.query(
      `UPDATE coupons SET ${updateFields.join(', ')} WHERE id = ?`,
      updateValues
    );
    
    if (result.affectedRows === 0) {
      return res.status(404).json({
        success: false,
        message: 'Coupon not found'
      });
    }
    
    // Get updated coupon
    const [updatedCoupon] = await pool.query(
      'SELECT * FROM coupons WHERE id = ?',
      [id]
    );
    
    return res.status(200).json({
      success: true,
      message: 'Coupon updated successfully',
      data: updatedCoupon[0]
    });
    
  } catch (error) {
    console.error('Error updating coupon:', error);
    
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(400).json({
        success: false,
        message: 'Coupon code already exists'
      });
    }
    
    return res.status(500).json({
      success: false,
      message: 'Failed to update coupon'
    });
  }
}

// Delete coupon
export async function deleteCoupon(req, res) {
  try {
    const { id } = req.params;
    
    const [result] = await pool.query(
      'DELETE FROM coupons WHERE id = ?',
      [id]
    );
    
    if (result.affectedRows === 0) {
      return res.status(404).json({
        success: false,
        message: 'Coupon not found'
      });
    }
    
    return res.status(200).json({
      success: true,
      message: 'Coupon deleted successfully'
    });
    
  } catch (error) {
    console.error('Error deleting coupon:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to delete coupon'
    });
  }
}

// Toggle coupon status
export async function toggleCouponStatus(req, res) {
  try {
    const { id } = req.params;
    
    const [result] = await pool.query(
      'UPDATE coupons SET is_active = NOT is_active, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
      [id]
    );
    
    if (result.affectedRows === 0) {
      return res.status(404).json({
        success: false,
        message: 'Coupon not found'
      });
    }
    
    // Get updated coupon
    const [updatedCoupon] = await pool.query(
      'SELECT * FROM coupons WHERE id = ?',
      [id]
    );
    
    return res.status(200).json({
      success: true,
      message: 'Coupon status updated successfully',
      data: updatedCoupon[0]
    });
    
  } catch (error) {
    console.error('Error toggling coupon status:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to update coupon status'
    });
  }
}

// Get coupon statistics
export async function getCouponStats(req, res) {
  try {
    const [stats] = await pool.query(`
      SELECT 
        COUNT(*) as total_coupons,
        SUM(CASE WHEN is_active = 1 AND end_date > CURDATE() THEN 1 ELSE 0 END) as active_coupons,
        SUM(CASE WHEN is_active = 0 THEN 1 ELSE 0 END) as inactive_coupons,
        SUM(CASE WHEN end_date <= CURDATE() THEN 1 ELSE 0 END) as expired_coupons,
        SUM(used_count) as total_usage,
        SUM(CASE WHEN DATE(created_at) = CURDATE() THEN 1 ELSE 0 END) as today_created,
        SUM(CASE WHEN DATE(created_at) >= DATE_SUB(CURDATE(), INTERVAL 7 DAY) THEN 1 ELSE 0 END) as week_created,
        SUM(CASE WHEN DATE(created_at) >= DATE_SUB(CURDATE(), INTERVAL 30 DAY) THEN 1 ELSE 0 END) as month_created
      FROM coupons
    `);
    
    return res.status(200).json({
      success: true,
      data: stats[0]
    });
    
  } catch (error) {
    console.error('Error fetching coupon stats:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to fetch coupon statistics'
    });
  }
}

// Validate coupon (for frontend use)
export async function validateCoupon(req, res) {
  try {
    const { code } = req.body;
    
    if (!code) {
      return res.status(400).json({
        success: false,
        message: 'Coupon code is required'
      });
    }
    
    const [coupons] = await pool.query(
      'SELECT * FROM coupons WHERE code = ? AND is_active = 1',
      [code.toUpperCase()]
    );
    
    if (coupons.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Invalid or inactive coupon code'
      });
    }
    
    const coupon = coupons[0];
    
    // Check if coupon is expired
    if (new Date(coupon.end_date) < new Date()) {
      return res.status(400).json({
        success: false,
        message: 'Coupon has expired'
      });
    }
    
    // Check if coupon has started
    if (new Date(coupon.start_date) > new Date()) {
      return res.status(400).json({
        success: false,
        message: 'Coupon is not yet active'
      });
    }
    
    // Check usage limit
    if (coupon.usage_limit && coupon.used_count >= coupon.usage_limit) {
      return res.status(400).json({
        success: false,
        message: 'Coupon usage limit reached'
      });
    }
    
    return res.status(200).json({
      success: true,
      message: 'Coupon is valid',
      data: {
        id: coupon.id,
        code: coupon.code,
        name: coupon.name,
        type: coupon.type,
        value: coupon.value,
        minAmount: coupon.min_amount,
        maxDiscount: coupon.max_discount
      }
    });
    
  } catch (error) {
    console.error('Error validating coupon:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to validate coupon'
    });
  }
}

// Redeem coupon (increment used_count)
export async function redeemCoupon(req, res) {
  try {
    const { code } = req.body;
    if (!code) {
      return res.status(400).json({ success: false, message: 'Coupon code is required' });
    }
    // Find active coupon by code
    const [coupons] = await pool.query(
      'SELECT * FROM coupons WHERE code = ? AND is_active = 1',
      [String(code).toUpperCase()]
    );
    if (coupons.length === 0) {
      return res.status(404).json({ success: false, message: 'Invalid or inactive coupon code' });
    }
    const coupon = coupons[0];
    // Check dates
    if (new Date(coupon.end_date) < new Date()) {
      return res.status(400).json({ success: false, message: 'Coupon has expired' });
    }
    if (new Date(coupon.start_date) > new Date()) {
      return res.status(400).json({ success: false, message: 'Coupon is not yet active' });
    }
    // Check usage limit
    if (coupon.usage_limit && coupon.used_count >= coupon.usage_limit) {
      return res.status(400).json({ success: false, message: 'Coupon usage limit reached' });
    }
    // Increment used_count
    await pool.query(
      'UPDATE coupons SET used_count = used_count + 1, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
      [coupon.id]
    );
    return res.status(200).json({ success: true, message: 'Coupon redeemed' });
  } catch (error) {
    console.error('Error redeeming coupon:', error);
    return res.status(500).json({ success: false, message: 'Failed to redeem coupon' });
  }
}

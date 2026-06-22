import { pool } from '../index.js';

// Get all help center content
export const getAllContent = async (req, res) => {
  try {
    const [rows] = await pool.query(`
      SELECT id, section_type, title, content, sort_order, is_active, created_at, updated_at
      FROM help_center 
      ORDER BY sort_order ASC, created_at ASC
    `);
    
    res.json({
      success: true,
      data: rows
    });
  } catch (error) {
    console.error('Error fetching help center content:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch help center content',
      error: error.message
    });
  }
};

// Get public help center content (no auth required)
export const getPublicContent = async (req, res) => {
  try {
    const [rows] = await pool.query(`
      SELECT id, section_type, title, content, sort_order
      FROM help_center 
      WHERE is_active = TRUE
      ORDER BY sort_order ASC, created_at ASC
    `);
    
    const introduction = rows.find(item => item.section_type === 'introduction');
    const faqs = rows.filter(item => item.section_type === 'faq');
    
    res.json({
      success: true,
      data: {
        introduction,
        faqs
      }
    });
  } catch (error) {
    console.error('Error fetching public help center content:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch help center content',
      error: error.message
    });
  }
};

// Get single help center item
export const getItem = async (req, res) => {
  try {
    const { id } = req.params;
    
    const [rows] = await pool.query(`
      SELECT id, section_type, title, content, sort_order, is_active, created_at, updated_at
      FROM help_center 
      WHERE id = ?
    `, [id]);
    
    if (rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Help center item not found'
      });
    }
    
    res.json({
      success: true,
      data: rows[0]
    });
  } catch (error) {
    console.error('Error fetching help center item:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch help center item',
      error: error.message
    });
  }
};

// Create new help center item
export const createItem = async (req, res) => {
  try {
    const { section_type, title, content, sort_order, is_active = true } = req.body;
    
    if (!title || !section_type) {
      return res.status(400).json({
        success: false,
        message: 'Title and section_type are required'
      });
    }
    
    // Get next sort order if not provided
    let finalSortOrder = sort_order;
    if (!finalSortOrder) {
      const [maxOrder] = await pool.query(`
        SELECT MAX(sort_order) as max_order FROM help_center WHERE section_type = ?
      `, [section_type]);
      finalSortOrder = (maxOrder[0]?.max_order || 0) + 1;
    }
    
    const [result] = await pool.query(`
      INSERT INTO help_center (section_type, title, content, sort_order, is_active)
      VALUES (?, ?, ?, ?, ?)
    `, [section_type, title, content || '', finalSortOrder, is_active]);
    
    res.status(201).json({
      success: true,
      message: 'Help center item created successfully',
      data: {
        id: result.insertId,
        section_type,
        title,
        content: content || '',
        sort_order: finalSortOrder,
        is_active
      }
    });
  } catch (error) {
    console.error('Error creating help center item:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to create help center item',
      error: error.message
    });
  }
};

// Update help center item
export const updateItem = async (req, res) => {
  try {
    const { id } = req.params;
    const { title, content, sort_order, is_active } = req.body;
    
    // Check if item exists
    const [existingRows] = await pool.query(`
      SELECT id FROM help_center WHERE id = ?
    `, [id]);
    
    if (existingRows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Help center item not found'
      });
    }
    
    // Build update query dynamically
    const updates = [];
    const values = [];
    
    if (title !== undefined) {
      updates.push('title = ?');
      values.push(title);
    }
    if (content !== undefined) {
      updates.push('content = ?');
      values.push(content);
    }
    if (sort_order !== undefined) {
      updates.push('sort_order = ?');
      values.push(sort_order);
    }
    if (is_active !== undefined) {
      updates.push('is_active = ?');
      values.push(is_active);
    }
    
    if (updates.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'No fields to update'
      });
    }
    
    values.push(id);
    
    await pool.query(`
      UPDATE help_center 
      SET ${updates.join(', ')}, updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `, values);
    
    res.json({
      success: true,
      message: 'Help center item updated successfully'
    });
  } catch (error) {
    console.error('Error updating help center item:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update help center item',
      error: error.message
    });
  }
};

// Delete help center item
export const deleteItem = async (req, res) => {
  try {
    const { id } = req.params;
    
    // Check if item exists
    const [existingRows] = await pool.query(`
      SELECT id FROM help_center WHERE id = ?
    `, [id]);
    
    if (existingRows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Help center item not found'
      });
    }
    
    await pool.query(`
      DELETE FROM help_center WHERE id = ?
    `, [id]);
    
    res.json({
      success: true,
      message: 'Help center item deleted successfully'
    });
  } catch (error) {
    console.error('Error deleting help center item:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to delete help center item',
      error: error.message
    });
  }
};

// Update multiple items (for reordering)
export const updateMultipleItems = async (req, res) => {
  try {
    const { items } = req.body;
    
    if (!Array.isArray(items)) {
      return res.status(400).json({
        success: false,
        message: 'Items array is required'
      });
    }
    
    // Use transaction for multiple updates
    const connection = await pool.getConnection();
    await connection.beginTransaction();
    
    try {
      for (const item of items) {
        const { id, title, content, sort_order, is_active } = item;
        
        if (!id) continue;
        
        await connection.query(`
          UPDATE help_center 
          SET title = ?, content = ?, sort_order = ?, is_active = ?, updated_at = CURRENT_TIMESTAMP
          WHERE id = ?
        `, [title, content || '', sort_order || 0, is_active !== false, id]);
      }
      
      await connection.commit();
      
      res.json({
        success: true,
        message: 'Help center items updated successfully'
      });
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }
  } catch (error) {
    console.error('Error updating multiple help center items:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update help center items',
      error: error.message
    });
  }
};

// Reorder items
export const reorderItems = async (req, res) => {
  try {
    const { items } = req.body;
    
    if (!Array.isArray(items)) {
      return res.status(400).json({
        success: false,
        message: 'Items array is required'
      });
    }
    
    const connection = await pool.getConnection();
    await connection.beginTransaction();
    
    try {
      for (let i = 0; i < items.length; i++) {
        const { id } = items[i];
        if (!id) continue;
        
        await connection.query(`
          UPDATE help_center 
          SET sort_order = ?, updated_at = CURRENT_TIMESTAMP
          WHERE id = ?
        `, [i + 1, id]);
      }
      
      await connection.commit();
      
      res.json({
        success: true,
        message: 'Help center items reordered successfully'
      });
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }
  } catch (error) {
    console.error('Error reordering help center items:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to reorder help center items',
      error: error.message
    });
  }
};

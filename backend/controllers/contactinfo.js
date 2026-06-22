import { pool } from '../index.js';

// Social media types supported
const SOCIAL_TYPES = ['whatsapp', 'instagram', 'facebook', 'twitter', 'linkedin', 'youtube', 'tiktok'];

// Helper: upsert a contact info row by contact_type
async function upsertContact({ contact_type, contact_value, display_name = null, is_primary = false, is_active = true, sort_order = 0 }) {
  const [existing] = await pool.execute(
    'SELECT id FROM contactinfo WHERE contact_type = ?',
    [contact_type]
  );
  if (existing.length > 0) {
    await pool.execute(
      'UPDATE contactinfo SET contact_value = ?, display_name = ?, is_primary = ?, is_active = ?, sort_order = ? WHERE contact_type = ?',
      [contact_value, display_name, is_primary, is_active, sort_order, contact_type]
    );
    return existing[0].id;
  }
  const [result] = await pool.execute(
    'INSERT INTO contactinfo (contact_type, contact_value, display_name, is_primary, is_active, sort_order) VALUES (?, ?, ?, ?, ?, ?)',
    [contact_type, contact_value, display_name, is_primary, is_active, sort_order]
  );
  return result.insertId;
}

// Get all contact information
export const getAllContactInfo = async (req, res) => {
  try {
    const [rows] = await pool.execute(
      'SELECT * FROM contactinfo ORDER BY sort_order, contact_type'
    );
    
    res.json({
      success: true,
      data: rows
    });
  } catch (error) {
    console.error('Error fetching contact info:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch contact information',
      error: error.message
    });
  }
};

// Get public contact information (for frontend display)
export const getPublicContactInfo = async (req, res) => {
  try {
    const [rows] = await pool.execute(
      'SELECT contact_type, contact_value, display_name, is_primary FROM contactinfo WHERE is_active = true ORDER BY sort_order, contact_type'
    );
    
    res.json({
      success: true,
      data: rows
    });
  } catch (error) {
    console.error('Error fetching public contact info:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch contact information',
      error: error.message
    });
  }
};

// Get single contact info by ID
export const getContactInfoById = async (req, res) => {
  try {
    const { id } = req.params;
    const [rows] = await pool.execute(
      'SELECT * FROM contactinfo WHERE id = ?',
      [id]
    );
    
    if (rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Contact information not found'
      });
    }
    
    res.json({
      success: true,
      data: rows[0]
    });
  } catch (error) {
    console.error('Error fetching contact info by ID:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch contact information',
      error: error.message
    });
  }
};

// Create new contact information
export const createContactInfo = async (req, res) => {
  try {
    const {
      contact_type,
      contact_value,
      display_name,
      is_primary = false,
      is_active = true,
      sort_order = 0
    } = req.body;
    
    // Validate required fields
    if (!contact_type || !contact_value) {
      return res.status(400).json({
        success: false,
        message: 'Contact type and value are required'
      });
    }
    
    // Check if contact type already exists
    const [existing] = await pool.execute(
      'SELECT id FROM contactinfo WHERE contact_type = ?',
      [contact_type]
    );
    
    if (existing.length > 0) {
      return res.status(409).json({
        success: false,
        message: 'Contact type already exists'
      });
    }
    
    const [result] = await pool.execute(
      `INSERT INTO contactinfo (contact_type, contact_value, display_name, is_primary, is_active, sort_order) 
       VALUES (?, ?, ?, ?, ?, ?)`,
      [contact_type, contact_value, display_name, is_primary, is_active, sort_order]
    );
    
    res.status(201).json({
      success: true,
      message: 'Contact information created successfully',
      data: {
        id: result.insertId,
        contact_type,
        contact_value,
        display_name,
        is_primary,
        is_active,
        sort_order
      }
    });
  } catch (error) {
    console.error('Error creating contact info:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to create contact information',
      error: error.message
    });
  }
};

// Update contact information
export const updateContactInfo = async (req, res) => {
  try {
    const { id } = req.params;
    const {
      contact_type,
      contact_value,
      display_name,
      is_primary,
      is_active,
      sort_order
    } = req.body;
    
    // Check if contact info exists
    const [existing] = await pool.execute(
      'SELECT * FROM contactinfo WHERE id = ?',
      [id]
    );
    
    if (existing.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Contact information not found'
      });
    }
    
    // Check if contact type already exists (excluding current record)
    if (contact_type && contact_type !== existing[0].contact_type) {
      const [duplicate] = await pool.execute(
        'SELECT id FROM contactinfo WHERE contact_type = ? AND id != ?',
        [contact_type, id]
      );
      
      if (duplicate.length > 0) {
        return res.status(409).json({
          success: false,
          message: 'Contact type already exists'
        });
      }
    }
    
    // Build dynamic update query
    const updateFields = [];
    const updateValues = [];
    
    if (contact_type !== undefined) {
      updateFields.push('contact_type = ?');
      updateValues.push(contact_type);
    }
    if (contact_value !== undefined) {
      updateFields.push('contact_value = ?');
      updateValues.push(contact_value);
    }
    if (display_name !== undefined) {
      updateFields.push('display_name = ?');
      updateValues.push(display_name);
    }
    if (is_primary !== undefined) {
      updateFields.push('is_primary = ?');
      updateValues.push(is_primary);
    }
    if (is_active !== undefined) {
      updateFields.push('is_active = ?');
      updateValues.push(is_active);
    }
    if (sort_order !== undefined) {
      updateFields.push('sort_order = ?');
      updateValues.push(sort_order);
    }
    
    if (updateFields.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'No fields to update'
      });
    }
    
    updateValues.push(id);
    
    await pool.execute(
      `UPDATE contactinfo SET ${updateFields.join(', ')} WHERE id = ?`,
      updateValues
    );
    
    res.json({
      success: true,
      message: 'Contact information updated successfully'
    });
  } catch (error) {
    console.error('Error updating contact info:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update contact information',
      error: error.message
    });
  }
};

// Delete contact information
export const deleteContactInfo = async (req, res) => {
  try {
    const { id } = req.params;
    
    // Check if contact info exists
    const [existing] = await pool.execute(
      'SELECT * FROM contactinfo WHERE id = ?',
      [id]
    );
    
    if (existing.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Contact information not found'
      });
    }
    
    await pool.execute('DELETE FROM contactinfo WHERE id = ?', [id]);
    
    res.json({
      success: true,
      message: 'Contact information deleted successfully'
    });
  } catch (error) {
    console.error('Error deleting contact info:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to delete contact information',
      error: error.message
    });
  }
};

// Bulk update contact information
export const bulkUpdateContactInfo = async (req, res) => {
  try {
    const { contactInfo, socialMedia } = req.body;
    
    if ((!contactInfo || typeof contactInfo !== 'object') && (!socialMedia || typeof socialMedia !== 'object')) {
      return res.status(400).json({
        success: false,
        message: 'No contact or social media data provided'
      });
    }
    
    const updates = [];
    
    if (contactInfo && typeof contactInfo === 'object') {
      for (const [contactType, data] of Object.entries(contactInfo)) {
        // Safely extract values with proper fallbacks
        const value = typeof data === 'object' ? (data.value || '') : (data || '');
        const displayName = typeof data === 'object' ? (data.display_name || null) : null;
        const isPrimary = typeof data === 'object' ? (data.is_primary || false) : false;
        const isActive = typeof data === 'object' ? (data.is_active !== undefined ? data.is_active : true) : true;
        const sortOrder = typeof data === 'object' ? (data.sort_order || 0) : 0;
        
        if (!value || value === '') continue;
        updates.push(upsertContact({
          contact_type: contactType,
          contact_value: value,
          display_name: displayName,
          is_primary: isPrimary,
          is_active: isActive,
          sort_order: sortOrder
        }));
      }
    }

    // Social media bulk upsert (whatsapp, instagram, facebook, twitter, linkedin, etc.)
    if (socialMedia && typeof socialMedia === 'object') {
      // Normalize WhatsApp: accept phone, build wa.me URL
      if (socialMedia.whatsapp) {
        const phoneRaw = socialMedia.whatsapp.phone || socialMedia.whatsapp.username || '';
        const phone = String(phoneRaw).replace(/\s|-/g, '');
        const url = phone ? `https://wa.me/${phone.replace(/[^0-9+]/g, '')}` : '';
        if (url) {
          updates.push(upsertContact({
            contact_type: 'whatsapp',
            contact_value: url,
            display_name: 'WhatsApp',
            is_primary: true,
            is_active: true,
            sort_order: 10
          }));
        }
      }
      // Other platforms: map username/profileUrl to displayable URL
      for (const platform of SOCIAL_TYPES.filter(t => t !== 'whatsapp')) {
        if (socialMedia[platform]) {
          const username = socialMedia[platform].username || '';
          const url = socialMedia[platform].profileUrl || socialMedia[platform].url || (username ? `https://${platform}.com/${username}` : '');
          if (url) {
            updates.push(upsertContact({
              contact_type: platform,
              contact_value: url,
              display_name: platform.charAt(0).toUpperCase() + platform.slice(1),
              is_primary: false,
              is_active: true,
              sort_order: 11
            }));
          }
        }
      }
    }
    
    if (updates.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'No valid contact or social media to update'
      });
    }
    
    await Promise.all(updates);
    
    res.json({
      success: true,
      message: 'Contact information updated successfully'
    });
  } catch (error) {
    console.error('Error bulk updating contact info:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update contact information',
      error: error.message
    });
  }
};

// Get contact info by type
export const getContactInfoByType = async (req, res) => {
  try {
    const { type } = req.params;
    const [rows] = await pool.execute(
      'SELECT * FROM contactinfo WHERE contact_type = ?',
      [type]
    );
    
    if (rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Contact information not found'
      });
    }
    
    res.json({
      success: true,
      data: rows[0]
    });
  } catch (error) {
    console.error('Error fetching contact info by type:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch contact information',
      error: error.message
    });
  }
};

// Get public social media links (subset of contactinfo)
export const getPublicSocialLinks = async (req, res) => {
  try {
    const placeholders = SOCIAL_TYPES.map(() => '?').join(',');
    const [rows] = await pool.execute(
      `SELECT contact_type, contact_value, display_name
       FROM contactinfo
       WHERE is_active = true AND contact_type IN (${placeholders})
       ORDER BY sort_order, contact_type`,
      SOCIAL_TYPES
    );
    res.json({ success: true, data: rows });
  } catch (error) {
    console.error('Error fetching public social links:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch social links', error: error.message });
  }
};

// Bulk update only social media links
export const bulkUpdateSocialLinks = async (req, res) => {
  try {
    const { socialMedia } = req.body;
    if (!socialMedia || typeof socialMedia !== 'object') {
      return res.status(400).json({ success: false, message: 'socialMedia object is required' });
    }
    const updates = [];
    if (socialMedia.whatsapp) {
      const phoneRaw = socialMedia.whatsapp.phone || socialMedia.whatsapp.username || '';
      const phone = String(phoneRaw).replace(/\s|-/g, '');
      const url = phone ? `https://wa.me/${phone.replace(/[^0-9+]/g, '')}` : '';
      if (url) updates.push(upsertContact({ contact_type: 'whatsapp', contact_value: url, display_name: 'WhatsApp', is_primary: true, is_active: true, sort_order: 10 }));
    }
    for (const platform of SOCIAL_TYPES.filter(t => t !== 'whatsapp')) {
      if (socialMedia[platform]) {
        const username = socialMedia[platform].username || '';
        const url = socialMedia[platform].profileUrl || socialMedia[platform].url || (username ? `https://${platform}.com/${username}` : '');
        if (url) updates.push(upsertContact({ contact_type: platform, contact_value: url, display_name: platform.charAt(0).toUpperCase() + platform.slice(1), is_primary: false, is_active: true, sort_order: 11 }));
      }
    }
    if (updates.length === 0) return res.status(400).json({ success: false, message: 'No social media to update' });
    await Promise.all(updates);
    res.json({ success: true, message: 'Social media links updated successfully' });
  } catch (error) {
    console.error('Error bulk updating social links:', error);
    res.status(500).json({ success: false, message: 'Failed to update social links', error: error.message });
  }
};

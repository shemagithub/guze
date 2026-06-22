import { pool } from '../index.js';

export async function createService(req, res) {
  try {
    const {
      name,
      description,
      price,
      duration,
      category,
      icon,
      rating,
      is_active = true
    } = req.body;

    // Validation
    if (!name || !description || !price || !duration || !category) {
      return res.status(400).json({ 
        error: 'Name, description, price, duration, and category are required fields.' 
      });
    }

    // Validate price format
    if (typeof price !== 'string' || price.trim() === '') {
      return res.status(400).json({ 
        error: 'Price must be a valid string.' 
      });
    }

    // Validate rating if provided
    if (rating && (rating < 0 || rating > 5)) {
      return res.status(400).json({ 
        error: 'Rating must be between 0 and 5.' 
      });
    }

    // Create new service
    const [result] = await pool.query(
      `INSERT INTO services (name, description, price, duration, category, icon, rating, is_active) 
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [name, description, price, duration, category, icon || '🔧', rating || 4.5, is_active]
    );

    // Get the created service
    const [newService] = await pool.query(
      'SELECT * FROM services WHERE id = ?',
      [result.insertId]
    );

    res.status(201).json({
      message: 'Service created successfully',
      service: newService[0]
    });

  } catch (err) {
    console.error('Error creating service:', err);
    res.status(500).json({ error: 'Failed to create service.' });
  }
}

export async function getServices(req, res) {
  try {
    const { category, is_active } = req.query;
    
    let query = 'SELECT * FROM services WHERE 1=1';
    let values = [];

    if (category && category !== 'All') {
      query += ' AND category = ?';
      values.push(category);
    }

    if (is_active !== undefined) {
      query += ' AND is_active = ?';
      values.push(is_active === 'true');
    }

    query += ' ORDER BY created_at DESC';

    const [rows] = await pool.query(query, values);
    
    res.json({
      message: 'Services retrieved successfully',
      count: rows.length,
      services: rows
    });
  } catch (err) {
    console.error('Error fetching services:', err);
    res.status(500).json({ error: 'Failed to fetch services.' });
  }
}

export async function getServiceById(req, res) {
  try {
    const { id } = req.params;
    
    const [rows] = await pool.query(
      'SELECT * FROM services WHERE id = ?',
      [id]
    );
    
    if (rows.length === 0) {
      return res.status(404).json({ error: 'Service not found.' });
    }
    
    res.json({
      message: 'Service retrieved successfully',
      service: rows[0]
    });
  } catch (err) {
    console.error('Error fetching service by ID:', err);
    res.status(500).json({ error: 'Failed to fetch service.' });
  }
}

export async function updateService(req, res) {
  try {
    const { id } = req.params;
    const {
      name,
      description,
      price,
      duration,
      category,
      icon,
      rating,
      is_active
    } = req.body;

    // Check if service exists
    const [existingService] = await pool.query(
      'SELECT * FROM services WHERE id = ?',
      [id]
    );

    if (existingService.length === 0) {
      return res.status(404).json({ error: 'Service not found.' });
    }

    // Validation for required fields if updating
    if (name && !name.trim()) {
      return res.status(400).json({ error: 'Name cannot be empty.' });
    }

    if (price && typeof price !== 'string') {
      return res.status(400).json({ 
        error: 'Price must be a valid string.' 
      });
    }

    if (rating !== undefined && (rating < 0 || rating > 5)) {
      return res.status(400).json({ 
        error: 'Rating must be between 0 and 5.' 
      });
    }

    // Build update query dynamically
    let fields = [];
    let values = [];
    
    if (name) { fields.push('name = ?'); values.push(name); }
    if (description) { fields.push('description = ?'); values.push(description); }
    if (price) { fields.push('price = ?'); values.push(price); }
    if (duration) { fields.push('duration = ?'); values.push(duration); }
    if (category) { fields.push('category = ?'); values.push(category); }
    if (icon) { fields.push('icon = ?'); values.push(icon); }
    if (rating !== undefined) { fields.push('rating = ?'); values.push(rating); }
    if (is_active !== undefined) { fields.push('is_active = ?'); values.push(is_active); }

    if (fields.length === 0) {
      return res.status(400).json({ error: 'No fields to update.' });
    }

    values.push(id);
    const [result] = await pool.query(
      `UPDATE services SET ${fields.join(', ')} WHERE id = ?`,
      values
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'Service not found.' });
    }

    // Get the updated service
    const [updatedService] = await pool.query(
      'SELECT * FROM services WHERE id = ?',
      [id]
    );

    res.json({
      message: 'Service updated successfully',
      service: updatedService[0]
    });

  } catch (err) {
    console.error('Error updating service:', err);
    res.status(500).json({ error: 'Failed to update service.' });
  }
}

export async function deleteService(req, res) {
  try {
    const { id } = req.params;
    
    // Check if service exists
    const [existingService] = await pool.query(
      'SELECT * FROM services WHERE id = ?',
      [id]
    );

    if (existingService.length === 0) {
      return res.status(404).json({ error: 'Service not found.' });
    }

    // Delete service
    const [result] = await pool.query(
      'DELETE FROM services WHERE id = ?',
      [id]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'Service not found.' });
    }

    res.json({
      message: 'Service deleted successfully',
      deletedService: existingService[0]
    });

  } catch (err) {
    console.error('Error deleting service:', err);
    res.status(500).json({ error: 'Failed to delete service.' });
  }
}

// Search services by various criteria
export async function searchServices(req, res) {
  try {
    const { q, category, min_rating, max_rating } = req.query;
    
    let query = 'SELECT * FROM services WHERE 1=1';
    let values = [];

    if (q) {
      query += ' AND (name LIKE ? OR description LIKE ? OR category LIKE ?)';
      const searchTerm = `%${q}%`;
      values.push(searchTerm, searchTerm, searchTerm);
    }

    if (category && category !== 'All') {
      query += ' AND category = ?';
      values.push(category);
    }

    if (min_rating) {
      query += ' AND rating >= ?';
      values.push(parseFloat(min_rating));
    }

    if (max_rating) {
      query += ' AND rating <= ?';
      values.push(parseFloat(max_rating));
    }

    query += ' ORDER BY rating DESC, created_at DESC';

    const [rows] = await pool.query(query, values);

    res.json({
      message: 'Search completed successfully',
      filters: { q, category, min_rating, max_rating },
      count: rows.length,
      services: rows
    });

  } catch (err) {
    console.error('Error searching services:', err);
    res.status(500).json({ error: 'Failed to search services.' });
  }
}

// Get service statistics
export async function getServiceStats(req, res) {
  try {
    // Total services
    const [totalResult] = await pool.query('SELECT COUNT(*) as total FROM services');
    
    // Services by category
    const [categoryResult] = await pool.query(
      'SELECT category, COUNT(*) as count FROM services GROUP BY category ORDER BY count DESC'
    );

    // Active vs inactive services
    const [statusResult] = await pool.query(
      'SELECT is_active, COUNT(*) as count FROM services GROUP BY is_active'
    );

    // Average rating
    const [ratingResult] = await pool.query(
      'SELECT AVG(rating) as avg_rating, MIN(rating) as min_rating, MAX(rating) as max_rating FROM services'
    );

    // Recent services (last 30 days)
    const [recentResult] = await pool.query(
      'SELECT COUNT(*) as recent FROM services WHERE created_at >= DATE_SUB(NOW(), INTERVAL 30 DAY)'
    );

    res.json({
      message: 'Service statistics retrieved successfully',
      stats: {
        total: totalResult[0].total,
        recent: recentResult[0].recent,
        averageRating: ratingResult[0].avg_rating,
        minRating: ratingResult[0].min_rating,
        maxRating: ratingResult[0].max_rating,
        byCategory: categoryResult,
        byStatus: statusResult
      }
    });

  } catch (err) {
    console.error('Error fetching service statistics:', err);
    res.status(500).json({ error: 'Failed to fetch service statistics.' });
  }
}

// Get service categories
export async function getServiceCategories(req, res) {
  try {
    const [rows] = await pool.query(
      'SELECT DISTINCT category FROM services ORDER BY category'
    );
    
    const categories = rows.map(row => row.category);
    
    res.json({
      message: 'Service categories retrieved successfully',
      categories: ['All', ...categories]
    });
  } catch (err) {
    console.error('Error fetching service categories:', err);
    res.status(500).json({ error: 'Failed to fetch service categories.' });
  }
}

import { pool } from '../index.js';
import fs from 'fs';
import path from 'path';
import { sendCustomOrderStatusChangeEmail, sendCustomOrderConfirmationEmail, sendCustomOrderAdminNotificationEmail } from '../services/emailService.js';

export async function createCustomOrder(req, res) {
  try {
    // Handle multer errors
    if (req.fileValidationError) {
      return res.status(400).json({ 
        error: req.fileValidationError 
      });
    }

    const { names, email, phone, idea } = req.body;
    const token = req.headers.authorization?.replace('Bearer ', '');
    
    // Validation
    if (!names || !email || !phone) {
      return res.status(400).json({ 
        error: 'Names, email, and phone are required fields.' 
      });
    }

    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return res.status(400).json({ 
        error: 'Please provide a valid email address.' 
      });
    }

    // Get user_id if token is provided
    let user_id = null;
    if (token) {
      try {
        const jwt = await import('jsonwebtoken');
        const decoded = jwt.default.verify(token, process.env.JWT_SECRET || 'your-secret-key');
        user_id = decoded.userId || decoded.id;
      } catch (err) {
        // Token invalid or expired, continue without user_id
        console.log('Token verification failed, proceeding without user_id');
      }
    }

    // Create custom order
    const [result] = await pool.query(
      `INSERT INTO custom_orders (user_id, names, email, phone, idea, status) 
       VALUES (?, ?, ?, ?, ?, 'pending')`,
      [user_id, names, email, phone, idea || null]
    );

    const orderId = result.insertId;

    // Handle image uploads
    // When using upload.array('images', 10), files are in req.files as an array
    const uploadedImages = [];
    if (req.files && req.files.length > 0) {
      for (const file of req.files) {
        if (file && file.filename) {
          try {
            const [imageResult] = await pool.query(
              `INSERT INTO custom_order_images (custom_order_id, image_filename, original_filename) 
               VALUES (?, ?, ?)`,
              [orderId, file.filename, file.originalname || file.filename]
            );
            uploadedImages.push({
              id: imageResult.insertId,
              filename: file.filename,
              original_filename: file.originalname || file.filename
            });
          } catch (imageErr) {
            console.error('Error inserting image:', imageErr);
            // Continue with other images even if one fails
          }
        }
      }
    }

    // Get the created order with images
    const [orderRows] = await pool.query(
      `SELECT co.*, 
              COALESCE(
                JSON_ARRAYAGG(
                  CASE 
                    WHEN coi.id IS NOT NULL THEN
                      JSON_OBJECT(
                        'id', coi.id,
                        'filename', coi.image_filename,
                        'original_filename', coi.original_filename
                      )
                    ELSE NULL
                  END
                ),
                JSON_ARRAY()
              ) as images
       FROM custom_orders co
       LEFT JOIN custom_order_images coi ON co.id = coi.custom_order_id
       WHERE co.id = ?
       GROUP BY co.id`,
      [orderId]
    );

    const order = orderRows[0] || {};
    
    // Parse images JSON and filter out nulls
    if (order.images) {
      try {
        const parsed = JSON.parse(order.images);
        // Filter out null values (from LEFT JOIN when no images)
        order.images = Array.isArray(parsed) ? parsed.filter(img => img && img.id && img.filename) : [];
      } catch (e) {
        console.error('Error parsing images JSON:', e);
        order.images = [];
      }
    } else {
      order.images = [];
    }
    
    // If no images from query but we have uploaded images, use those
    if (order.images.length === 0 && uploadedImages.length > 0) {
      order.images = uploadedImages;
    }

    // Send confirmation email to customer (fire and forget)
    sendCustomOrderConfirmationEmail(order)
      .then((result) => {
        if (!result?.success) {
          console.error(`❌ Failed to send custom order confirmation email to ${order.email} for order #${order.id}:`, result?.error);
        }
      })
      .catch((emailErr) => {
        console.error(`❌ Error sending custom order confirmation email to ${order.email} for order #${order.id}:`, emailErr);
      });

    // Send notification email to admin
    sendCustomOrderAdminNotificationEmail({ ...order, images: uploadedImages.length ? uploadedImages : order.images })
      .then((result) => {
        if (!result?.success) {
          console.error(`❌ Failed to send admin notification email for custom order #${order.id}:`, result?.error);
        }
      })
      .catch((emailErr) => {
        console.error(`❌ Error sending admin notification email for custom order #${order.id}:`, emailErr);
      });

    res.status(201).json({
      success: true,
      message: 'Custom order created successfully',
      order: order
    });
  } catch (err) {
    console.error('Error creating custom order:', err);
    res.status(500).json({ 
      error: 'Failed to create custom order.',
      message: err.message 
    });
  }
}

export async function getCustomOrders(req, res) {
  try {
    const token = req.headers.authorization?.replace('Bearer ', '');
    
    // Check if user is admin
    let isAdmin = false;
    if (token) {
      try {
        const jwt = await import('jsonwebtoken');
        const decoded = jwt.default.verify(token, process.env.JWT_SECRET || 'your-secret-key');
        const userId = decoded.userId || decoded.id;
        
        // Check if user is admin
        const [users] = await pool.query('SELECT role FROM users WHERE id = ?', [userId]);
        if (users.length > 0 && users[0].role === 'admin') {
          isAdmin = true;
        }
      } catch (err) {
        // Token invalid, continue
      }
    }

    let query = `
      SELECT co.*, 
             COALESCE(
               JSON_ARRAYAGG(
                 CASE 
                   WHEN coi.id IS NOT NULL THEN
                     JSON_OBJECT(
                       'id', coi.id,
                       'filename', coi.image_filename,
                       'original_filename', coi.original_filename
                     )
                   ELSE NULL
                 END
               ),
               JSON_ARRAY()
             ) as images
      FROM custom_orders co
      LEFT JOIN custom_order_images coi ON co.id = coi.custom_order_id
    `;

    const params = [];

    // If not admin, only show user's own orders
    if (!isAdmin && token) {
      try {
        const jwt = await import('jsonwebtoken');
        const decoded = jwt.default.verify(token, process.env.JWT_SECRET || 'your-secret-key');
        const userId = decoded.userId || decoded.id;
        query += ' WHERE co.user_id = ?';
        params.push(userId);
      } catch (err) {
        // Token invalid, return empty
        return res.json([]);
      }
    } else if (!isAdmin) {
      // No token and not admin, return empty
      return res.json([]);
    }

    query += ' GROUP BY co.id ORDER BY co.created_at DESC';

    const [rows] = await pool.query(query, params);

    // Parse JSON images
    const orders = rows.map(order => {
      if (order.images) {
        try {
          const parsed = JSON.parse(order.images);
          // Filter out null values (from LEFT JOIN when no images exist)
          order.images = Array.isArray(parsed) ? parsed.filter(img => img && img.id && img.filename) : [];
        } catch (e) {
          console.error('Error parsing images JSON:', e);
          order.images = [];
        }
      } else {
        order.images = [];
      }
      return order;
    });

    res.json(orders);
  } catch (err) {
    console.error('Error fetching custom orders:', err);
    res.status(500).json({ error: 'Failed to fetch custom orders.' });
  }
}

export async function getCustomOrderById(req, res) {
  try {
    const { id } = req.params;
    const token = req.headers.authorization?.replace('Bearer ', '');

    let query = `
      SELECT co.*, 
             COALESCE(
               JSON_ARRAYAGG(
                 CASE 
                   WHEN coi.id IS NOT NULL THEN
                     JSON_OBJECT(
                       'id', coi.id,
                       'filename', coi.image_filename,
                       'original_filename', coi.original_filename
                     )
                   ELSE NULL
                 END
               ),
               JSON_ARRAY()
             ) as images
      FROM custom_orders co
      LEFT JOIN custom_order_images coi ON co.id = coi.custom_order_id
      WHERE co.id = ?
      GROUP BY co.id
    `;

    const [rows] = await pool.query(query, [id]);

    if (rows.length === 0) {
      return res.status(404).json({ error: 'Custom order not found.' });
    }

    const order = rows[0];

    // Check if user has permission (admin or owner)
    if (token) {
      try {
        const jwt = await import('jsonwebtoken');
        const decoded = jwt.default.verify(token, process.env.JWT_SECRET || 'your-secret-key');
        const userId = decoded.userId || decoded.id;
        
        const [users] = await pool.query('SELECT role FROM users WHERE id = ?', [userId]);
        const isAdmin = users.length > 0 && users[0].role === 'admin';
        
        if (!isAdmin && order.user_id !== userId) {
          return res.status(403).json({ error: 'Access denied.' });
        }
      } catch (err) {
        // Token invalid, check if order has user_id
        if (order.user_id) {
          return res.status(403).json({ error: 'Access denied.' });
        }
      }
    } else if (order.user_id) {
      // No token but order has user_id, deny access
      return res.status(403).json({ error: 'Access denied.' });
    }

    // Parse JSON images
    if (order.images) {
      try {
        const parsed = JSON.parse(order.images);
        // Filter out null values (from LEFT JOIN when no images exist)
        order.images = Array.isArray(parsed) ? parsed.filter(img => img && img.id && img.filename) : [];
      } catch (e) {
        console.error('Error parsing images JSON:', e);
        order.images = [];
      }
    } else {
      order.images = [];
    }

    res.json(order);
  } catch (err) {
    console.error('Error fetching custom order:', err);
    res.status(500).json({ error: 'Failed to fetch custom order.' });
  }
}

export async function updateCustomOrderStatus(req, res) {
  try {
    const { id } = req.params;
    const { status } = req.body;
    const token = req.headers.authorization?.replace('Bearer ', '');

    // Validate status
    const validStatuses = ['pending', 'reviewing', 'in_progress', 'completed', 'cancelled'];
    if (!status || !validStatuses.includes(status)) {
      return res.status(400).json({ 
        error: 'Invalid status. Must be one of: ' + validStatuses.join(', ') 
      });
    }

    // Check if user is admin
    if (!token) {
      return res.status(401).json({ error: 'Authentication required.' });
    }

    try {
      const jwt = await import('jsonwebtoken');
      const decoded = jwt.default.verify(token, process.env.JWT_SECRET || 'your-secret-key');
      const userId = decoded.userId || decoded.id;
      
      const [users] = await pool.query('SELECT role FROM users WHERE id = ?', [userId]);
      if (users.length === 0 || users[0].role !== 'admin') {
        return res.status(403).json({ error: 'Admin access required.' });
      }
    } catch (err) {
      return res.status(401).json({ error: 'Invalid token.' });
    }

    // Get current order to check old status
    const [currentOrder] = await pool.query('SELECT * FROM custom_orders WHERE id = ?', [id]);
    
    if (currentOrder.length === 0) {
      return res.status(404).json({ error: 'Custom order not found.' });
    }

    const oldStatus = currentOrder[0].status;

    // Update status
    await pool.query(
      'UPDATE custom_orders SET status = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
      [status, id]
    );

    // Get updated order with all information
    const [rows] = await pool.query('SELECT * FROM custom_orders WHERE id = ?', [id]);
    
    if (rows.length === 0) {
      return res.status(404).json({ error: 'Custom order not found.' });
    }

    const updatedOrder = rows[0];

    // Send email notification if status changed
    if (oldStatus !== status && updatedOrder.email) {
      try {
        // Send status change email asynchronously (don't wait for it)
        sendCustomOrderStatusChangeEmail(updatedOrder, oldStatus, status)
          .then((result) => {
            if (result.success) {
              console.log(`✅ Custom order status change email sent successfully to ${updatedOrder.email} for order #${id}`);
            } else {
              console.error(`❌ Failed to send custom order status change email to ${updatedOrder.email} for order #${id}:`, result.error);
            }
          })
          .catch((error) => {
            console.error(`❌ Error sending custom order status change email to ${updatedOrder.email} for order #${id}:`, error);
          });
      } catch (emailError) {
        // Log error but don't fail the request
        console.error('Error sending custom order status change email:', emailError);
      }
    }

    res.json({
      success: true,
      message: 'Custom order status updated successfully',
      order: updatedOrder
    });
  } catch (err) {
    console.error('Error updating custom order status:', err);
    res.status(500).json({ error: 'Failed to update custom order status.' });
  }
}

export async function deleteCustomOrder(req, res) {
  try {
    const { id } = req.params;
    const token = req.headers.authorization?.replace('Bearer ', '');

    // Check if user is admin
    if (!token) {
      return res.status(401).json({ error: 'Authentication required.' });
    }

    try {
      const jwt = await import('jsonwebtoken');
      const decoded = jwt.default.verify(token, process.env.JWT_SECRET || 'your-secret-key');
      const userId = decoded.userId || decoded.id;
      
      const [users] = await pool.query('SELECT role FROM users WHERE id = ?', [userId]);
      const isAdmin = users.length > 0 && users[0].role === 'admin';
      
      // Get order to check ownership
      const [orderRows] = await pool.query('SELECT user_id FROM custom_orders WHERE id = ?', [id]);
      
      if (orderRows.length === 0) {
        return res.status(404).json({ error: 'Custom order not found.' });
      }

      const order = orderRows[0];
      
      // Only admin or owner can delete
      if (!isAdmin && order.user_id !== userId) {
        return res.status(403).json({ error: 'Access denied.' });
      }
    } catch (err) {
      return res.status(401).json({ error: 'Invalid token.' });
    }

    // Get images before deleting
    const [images] = await pool.query(
      'SELECT image_filename FROM custom_order_images WHERE custom_order_id = ?',
      [id]
    );

    // Delete images from filesystem
    const customOrderImageDir = path.join(process.cwd(), 'customOrderImage');
    for (const image of images) {
      if (image.image_filename) {
        const imagePath = path.join(customOrderImageDir, image.image_filename);
        if (fs.existsSync(imagePath)) {
          try {
            fs.unlinkSync(imagePath);
          } catch (err) {
            console.error('Error deleting image file:', err);
          }
        }
      }
    }

    // Delete from database
    await pool.query('DELETE FROM custom_order_images WHERE custom_order_id = ?', [id]);
    await pool.query('DELETE FROM custom_orders WHERE id = ?', [id]);

    res.json({
      success: true,
      message: 'Custom order deleted successfully'
    });
  } catch (err) {
    console.error('Error deleting custom order:', err);
    res.status(500).json({ error: 'Failed to delete custom order.' });
  }
}


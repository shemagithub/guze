import { pool } from '../db.js';
import fs from 'fs';
import path from 'path';
import { sendCustomOrderStatusChangeEmail, sendCustomOrderConfirmationEmail, sendCustomOrderAdminNotificationEmail, sendCustomOrderQuoteEmail, sendCustomOrderPaymentReceivedEmail, buildCustomOrderReceiptAttachment } from '../services/emailService.js';
import {
  notifyCustomOrderQuote,
  notifyCustomOrderStatus,
  notifyUser,
  resolveUserIdByEmail,
} from '../services/notificationService.js';

const VALID_STATUSES = ['pending', 'reviewing', 'awaiting_payment', 'in_progress', 'completed', 'cancelled'];

async function getUserFromBearerToken(token) {
  if (!token) return null;
  try {
    const jwt = await import('jsonwebtoken');
    const decoded = jwt.default.verify(token, process.env.JWT_SECRET || 'your-secret-key');
    const userId = decoded.userId || decoded.id;
    const [users] = await pool.query('SELECT id, email, role FROM users WHERE id = ?', [userId]);
    if (!users.length) return null;
    return users[0];
  } catch {
    return null;
  }
}

export async function linkCustomOrdersToUserByEmail(userId, email) {
  if (!userId || !email) return;
  await pool.query(
    `UPDATE custom_orders SET user_id = ? WHERE user_id IS NULL AND LOWER(TRIM(email)) = LOWER(TRIM(?))`,
    [userId, email]
  );
}

export function userCanAccessCustomOrder(order, user) {
  if (!order || !user) return false;
  if (user.role === 'admin') return true;
  if (order.user_id && Number(order.user_id) === Number(user.id)) return true;
  const orderEmail = String(order.email || '').trim().toLowerCase();
  const userEmail = String(user.email || '').trim().toLowerCase();
  return Boolean(orderEmail && userEmail && orderEmail === userEmail);
}

async function requireAdmin(token) {
  if (!token) {
    const err = new Error('Authentication required.');
    err.status = 401;
    throw err;
  }
  const jwt = await import('jsonwebtoken');
  const decoded = jwt.default.verify(token, process.env.JWT_SECRET || 'your-secret-key');
  const userId = decoded.userId || decoded.id;
  const [users] = await pool.query('SELECT role FROM users WHERE id = ?', [userId]);
  if (users.length === 0 || users[0].role !== 'admin') {
    const err = new Error('Admin access required.');
    err.status = 403;
    throw err;
  }
  return userId;
}

async function fetchCustomOrderWithImages(id) {
  const [rows] = await pool.query(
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
    [id]
  );
  if (!rows.length) return null;
  const order = rows[0];
  if (order.images) {
    try {
      const parsed = JSON.parse(order.images);
      order.images = Array.isArray(parsed) ? parsed.filter((img) => img && img.id && img.filename) : [];
    } catch {
      order.images = [];
    }
  } else {
    order.images = [];
  }
  return order;
}

export async function getCustomOrderWithImages(id) {
  return fetchCustomOrderWithImages(id);
}

async function resolveCustomOrderPaymentMethod(customOrderId, manual = false) {
  if (manual) return 'Manual / Bank / Cash';
  try {
    const [rows] = await pool.query(
      `SELECT payment_method FROM payment_transactions
       WHERE custom_order_id = ? AND type = 'collection'
       ORDER BY created_at DESC LIMIT 1`,
      [customOrderId]
    );
    const method = rows[0]?.payment_method;
    if (!method) return 'Online Payment';
    if (method === 'card') return 'Card (Visa / Mastercard)';
    if (method === 'mtn') return 'MTN Mobile Money';
    if (method === 'airtel') return 'Airtel Money';
    return String(method);
  } catch {
    return 'Online Payment';
  }
}

/** Mark custom order paid and move to in_progress when appropriate. */
export async function applyCustomOrderPaymentSuccess(customOrderId, { manual = false } = {}) {
  const [rows] = await pool.query('SELECT * FROM custom_orders WHERE id = ?', [customOrderId]);
  if (!rows.length) return null;

  const order = rows[0];
  if (order.payment_status === 'paid') {
    return fetchCustomOrderWithImages(customOrderId);
  }

  const oldStatus = order.status;

  await pool.query(
    `UPDATE custom_orders SET
      payment_status = 'paid',
      paid_at = NOW(),
      status = CASE WHEN status IN ('completed', 'cancelled') THEN status ELSE 'in_progress' END,
      updated_at = NOW()
     WHERE id = ?`,
    [customOrderId]
  );

  const updatedOrder = await fetchCustomOrderWithImages(customOrderId);

  if (updatedOrder?.email) {
    const paymentMethod = await resolveCustomOrderPaymentMethod(customOrderId, manual);
    try {
      const emailResult = await sendCustomOrderPaymentReceivedEmail(updatedOrder, {
        manual,
        paymentMethod,
      });
      if (!emailResult?.success) {
        console.error(
          `Custom order #${customOrderId} payment email failed:`,
          emailResult?.error || 'unknown error'
        );
      }
    } catch (emailErr) {
      console.error(`Custom order #${customOrderId} payment email error:`, emailErr);
    }
    if (oldStatus !== updatedOrder.status) {
      sendCustomOrderStatusChangeEmail(updatedOrder, oldStatus, updatedOrder.status).catch((err) => {
        console.error(`Custom order #${customOrderId} status email error:`, err);
      });
    }
  }

  (async () => {
    const uid =
      updatedOrder?.user_id ||
      (await resolveUserIdByEmail(updatedOrder?.email));
    if (!uid) return;
    await notifyUser({
      userId: uid,
      type: 'custom_order_payment',
      title: 'Custom order payment received',
      body: `Payment for custom order #${customOrderId} was received. Thank you!`,
      entityType: 'custom_order',
      entityId: customOrderId,
      data: { screen: 'Profile', tab: 'custom', customOrderId },
    });
    if (oldStatus !== updatedOrder?.status) {
      await notifyCustomOrderStatus(uid, updatedOrder, oldStatus, updatedOrder.status);
    }
  })().catch(() => {});

  return updatedOrder;
}

export async function createCustomOrder(req, res) {
  try {
    // Handle multer errors
    if (req.fileValidationError) {
      return res.status(400).json({ 
        error: req.fileValidationError 
      });
    }

    const { names, email, phone, idea, shoe_option: shoeOptionRaw } = req.body;
    const token = req.headers.authorization?.replace('Bearer ', '');
    const shoeOption = String(shoeOptionRaw || 'company').trim().toLowerCase();
    
    // Validation
    if (!names?.trim() || !email?.trim() || !phone?.trim()) {
      return res.status(400).json({ 
        error: 'Names, email, and phone are required fields.' 
      });
    }

    if (!idea?.trim()) {
      return res.status(400).json({
        error: 'Please describe your custom order idea.',
      });
    }

    if (!['company', 'own'].includes(shoeOption)) {
      return res.status(400).json({
        error: 'Invalid shoe option. Choose company shoes or your own shoes.',
      });
    }

    const shoeFile = req.files?.shoe_image?.[0] || null;
    if (shoeOption === 'own' && !shoeFile) {
      return res.status(400).json({
        error: 'Please upload a photo of your shoes when using your own pair.',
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
      `INSERT INTO custom_orders (
         user_id, names, email, phone, idea, shoe_option,
         shoe_image_filename, shoe_image_original_filename, status
       ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'pending')`,
      [
        user_id,
        names,
        email,
        phone,
        idea || null,
        shoeOption,
        shoeOption === 'own' && shoeFile ? shoeFile.filename : null,
        shoeOption === 'own' && shoeFile ? shoeFile.originalname || shoeFile.filename : null,
      ]
    );

    const orderId = result.insertId;

    // Handle reference image uploads
    const uploadedImages = [];
    const referenceFiles = req.files?.images || [];
    if (referenceFiles.length > 0) {
      for (const file of referenceFiles) {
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

    if (user_id || order.user_id) {
      notifyUser({
        userId: user_id || order.user_id,
        type: 'custom_order_placed',
        title: 'Custom order submitted',
        body: `We received your custom order #${order.id}. We'll review it and get back to you.`,
        entityType: 'custom_order',
        entityId: order.id,
        data: { screen: 'Profile', tab: 'custom', customOrderId: order.id },
      }).catch(() => {});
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

    // If not admin, only show user's own orders (by account or matching email)
    if (!isAdmin && token) {
      const authUser = await getUserFromBearerToken(token);
      if (!authUser) {
        return res.json([]);
      }
      await linkCustomOrdersToUserByEmail(authUser.id, authUser.email);
      query += ' WHERE (co.user_id = ? OR LOWER(TRIM(co.email)) = LOWER(TRIM(?)))';
      params.push(authUser.id, authUser.email);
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
      const authUser = await getUserFromBearerToken(token);
      if (!authUser) {
        if (order.user_id) {
          return res.status(403).json({ error: 'Access denied.' });
        }
      } else if (!userCanAccessCustomOrder(order, authUser)) {
        return res.status(403).json({ error: 'Access denied.' });
      } else {
        await linkCustomOrdersToUserByEmail(authUser.id, authUser.email);
        if (!order.user_id) {
          order.user_id = authUser.id;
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
    if (!status || !VALID_STATUSES.includes(status)) {
      return res.status(400).json({ 
        error: 'Invalid status. Must be one of: ' + VALID_STATUSES.join(', ') 
      });
    }

    // Check if user is admin
    if (!token) {
      return res.status(401).json({ error: 'Authentication required.' });
    }

    try {
      await requireAdmin(token);
    } catch (err) {
      return res.status(err.status || 401).json({ error: err.message });
    }

    // Get current order to check old status
    const [currentOrder] = await pool.query('SELECT * FROM custom_orders WHERE id = ?', [id]);
    
    if (currentOrder.length === 0) {
      return res.status(404).json({ error: 'Custom order not found.' });
    }

    const oldStatus = currentOrder[0].status;
    const paymentStatus = currentOrder[0].payment_status || 'none';

    if (status === 'in_progress' && paymentStatus !== 'paid') {
      return res.status(400).json({
        error: 'Customer must pay before work can start. Set a quote and wait for payment, or mark as paid manually.',
      });
    }

    if (status === 'completed' && paymentStatus !== 'paid') {
      return res.status(400).json({
        error: 'Order must be paid before it can be marked completed.',
      });
    }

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

    (async () => {
      if (oldStatus === status) return;
      const uid =
        updatedOrder.user_id ||
        (await resolveUserIdByEmail(updatedOrder.email));
      if (uid) {
        await notifyCustomOrderStatus(uid, updatedOrder, oldStatus, status);
      }
    })().catch(() => {});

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
    const [orderMeta] = await pool.query(
      'SELECT shoe_image_filename FROM custom_orders WHERE id = ?',
      [id]
    );
    const [images] = await pool.query(
      'SELECT image_filename FROM custom_order_images WHERE custom_order_id = ?',
      [id]
    );

    // Delete images from filesystem
    const customOrderImageDir = path.join(process.cwd(), 'customOrderImage');
    const deleteImageFile = (filename) => {
      if (!filename) return;
      const imagePath = path.join(customOrderImageDir, filename);
      if (fs.existsSync(imagePath)) {
        try {
          fs.unlinkSync(imagePath);
        } catch (err) {
          console.error('Error deleting image file:', err);
        }
      }
    };

    for (const image of images) {
      deleteImageFile(image.image_filename);
    }
    deleteImageFile(orderMeta[0]?.shoe_image_filename);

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

/** Admin: set quoted price after contacting customer — customer can then pay online. */
export async function quoteCustomOrder(req, res) {
  try {
    const { id } = req.params;
    const token = req.headers.authorization?.replace('Bearer ', '');
    const { quoted_price, currency = 'RWF', estimated_completion_date, quote_message } = req.body;

    try {
      await requireAdmin(token);
    } catch (err) {
      return res.status(err.status || 401).json({ error: err.message });
    }

    const price = Number(quoted_price);
    if (!Number.isFinite(price) || price <= 0) {
      return res.status(400).json({ error: 'quoted_price must be a positive number.' });
    }

    const [currentOrder] = await pool.query('SELECT * FROM custom_orders WHERE id = ?', [id]);
    if (!currentOrder.length) {
      return res.status(404).json({ error: 'Custom order not found.' });
    }

    const oldStatus = currentOrder[0].status;

    await pool.query(
      `UPDATE custom_orders SET
        quoted_price = ?,
        currency = ?,
        estimated_completion_date = ?,
        quote_message = ?,
        status = 'awaiting_payment',
        payment_status = 'awaiting_payment',
        quoted_at = NOW(),
        updated_at = NOW()
       WHERE id = ?`,
      [
        price,
        String(currency || 'RWF').toUpperCase(),
        estimated_completion_date || null,
        quote_message?.trim() || null,
        id,
      ]
    );

    const updatedOrder = await fetchCustomOrderWithImages(id);

    if (updatedOrder?.email) {
      sendCustomOrderQuoteEmail(updatedOrder)
        .then((result) => {
          if (!result?.success) {
            console.error(`Failed to send custom order quote email for #${id}:`, result?.error);
          }
        })
        .catch((e) => console.error('Quote email error:', e));
    }

    (async () => {
      const uid =
        updatedOrder?.user_id ||
        (await resolveUserIdByEmail(updatedOrder?.email));
      if (uid) {
        await notifyCustomOrderQuote(
          uid,
          updatedOrder,
          updatedOrder?.quoted_price
        );
        if (oldStatus !== 'awaiting_payment') {
          await notifyCustomOrderStatus(uid, updatedOrder, oldStatus, 'awaiting_payment');
        }
      }
    })().catch(() => {});

    if (oldStatus !== 'awaiting_payment' && updatedOrder?.email) {
      sendCustomOrderStatusChangeEmail(updatedOrder, oldStatus, 'awaiting_payment').catch(() => {});
    }

    res.json({
      success: true,
      message: 'Quote sent. Customer can pay from their profile.',
      order: updatedOrder,
    });
  } catch (err) {
    console.error('Error quoting custom order:', err);
    res.status(500).json({ error: 'Failed to set custom order quote.' });
  }
}

/** Admin: mark custom order as paid manually (cash, bank transfer, etc.). */
export async function markCustomOrderPaidAdmin(req, res) {
  try {
    const { id } = req.params;
    const token = req.headers.authorization?.replace('Bearer ', '');

    try {
      await requireAdmin(token);
    } catch (err) {
      return res.status(err.status || 401).json({ error: err.message });
    }

    const [rows] = await pool.query('SELECT * FROM custom_orders WHERE id = ?', [id]);
    if (!rows.length) {
      return res.status(404).json({ error: 'Custom order not found.' });
    }

    const order = rows[0];
    if (order.payment_status === 'paid') {
      return res.status(400).json({ error: 'Order is already marked as paid.' });
    }

    const updatedOrder = await applyCustomOrderPaymentSuccess(id, { manual: true });

    res.json({
      success: true,
      message: 'Custom order marked as paid.',
      order: updatedOrder,
    });
  } catch (err) {
    console.error('Error marking custom order paid:', err);
    res.status(500).json({ error: 'Failed to mark custom order as paid.' });
  }
}

/** Download PDF receipt for a paid custom order (owner or admin). */
export async function getCustomOrderReceipt(req, res) {
  try {
    const { id } = req.params;
    const token = req.headers.authorization?.replace('Bearer ', '');

    const order = await fetchCustomOrderWithImages(id);
    if (!order) {
      return res.status(404).json({ error: 'Custom order not found.' });
    }

    if (order.payment_status !== 'paid') {
      return res.status(400).json({ error: 'Receipt is available after payment is completed.' });
    }

    if (!token) {
      return res.status(401).json({ error: 'Authentication required.' });
    }

    const authUser = await getUserFromBearerToken(token);
    if (!authUser || !userCanAccessCustomOrder(order, authUser)) {
      return res.status(403).json({ error: 'Access denied.' });
    }

    const paymentMethod = await resolveCustomOrderPaymentMethod(id, false);
    const { pdfBuffer, pdfFilename } = await buildCustomOrderReceiptAttachment(order, paymentMethod);

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${pdfFilename}"`);
    res.send(pdfBuffer);
  } catch (err) {
    console.error('Error generating custom order receipt:', err);
    res.status(500).json({ error: 'Failed to generate receipt.' });
  }
}


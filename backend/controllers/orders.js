import { pool } from '../db.js';

function formFieldText(formData, field) {
  const val = formData?.[field];
  if (val == null) return '';
  if (typeof val === 'object' && val.name) return String(val.name).trim();
  return String(val).trim();
}
import { 
  sendOrderConfirmationEmail, 
  sendInvoiceEmail, 
  sendPaidReceiptEmail,
  sendAdminOrderNotificationEmail,
  sendOrderStatusChangeEmail,
  sendPaymentStatusChangeEmail
} from '../services/emailService.js';
import {
  notifyOrderPaymentChange,
  notifyOrderPlaced,
  notifyOrderStatusChange,
} from '../services/notificationService.js';
import { clearCartByUserId } from './cart.js';
import { resolveDeliveryFee } from '../services/deliveryFeeService.js';
import { resolveOrderPricingMultiplier, applyRegionalPrice } from '../services/pricingRegionService.js';
import { normalizeRwandaPhone } from '../services/xentriPayService.js';
import { v4 as uuidv4 } from 'uuid';

// Generate unique order number
const generateOrderNumber = () => {
  const timestamp = Date.now().toString().slice(-6);
  const random = Math.random().toString(36).substr(2, 4).toUpperCase();
  return `GUZE-${timestamp}-${random}`;
};

// Create new order
export async function createOrder(req, res) {
  let connection;
  try {
    connection = await pool.getConnection();
    await connection.beginTransaction();
    
    const {
      paymentMethod,
      formData,
      cartData,
      fromCart,
      selectedCurrency
    } = req.body;

    // Check if user is authenticated
    if (!req.user || !req.user.id) {
      await connection.rollback();
      return res.status(401).json({
        success: false,
        message: 'Authentication required to create order. Please log in again.',
        error: 'User not authenticated',
        errorCode: 'AUTH_REQUIRED'
      });
    }

    // Verify user still exists in database (double-check, in case user was deleted after middleware)
    const [userCheck] = await connection.execute(
      'SELECT id, status FROM users WHERE id = ?',
      [req.user.id]
    );

    if (userCheck.length === 0) {
      await connection.rollback();
      console.error(`User ID ${req.user.id} from token does not exist in users table`);
      return res.status(401).json({
        success: false,
        message: 'Your account was not found. Please log out and log in again.',
        error: 'User ID from token does not exist in database',
        errorCode: 'USER_NOT_FOUND',
        requiresReauth: true
      });
    }

    // Check if user account is active
    const user = userCheck[0];
    if (user.status === 'inactive' || user.status === 'deleted') {
      await connection.rollback();
      console.error(`User ID ${user.id} account is inactive or deleted`);
      return res.status(403).json({
        success: false,
        message: 'Your account is inactive. Please contact support.',
        error: 'User account is inactive',
        errorCode: 'USER_INACTIVE'
      });
    }

    // Validate required data
    if (!paymentMethod || !formData || !cartData) {
      return res.status(400).json({
        success: false,
        message: 'Missing required order data'
      });
    }

    // Validate payment method
    const validPaymentMethods = ['card', 'mobile', 'crypto', 'whatsapp_assisted'];
    if (!validPaymentMethods.includes(paymentMethod)) {
      return res.status(400).json({
        success: false,
        message: `Invalid payment method: ${paymentMethod}. Valid methods are: ${validPaymentMethods.join(', ')}`
      });
    }

    // Validate form data fields
    const requiredFields = ['firstName', 'lastName', 'email', 'address', 'city', 'state', 'country', 'postalCode'];
    const missingFields = requiredFields.filter((field) => !formFieldText(formData, field));
    
    if (missingFields.length > 0) {
      return res.status(400).json({
        success: false,
        message: 'Missing required form fields: ' + missingFields.join(', '),
        details: {
          missingFields: missingFields,
          formData: formData
        }
      });
    }

    // Generate order number
    const orderNumber = generateOrderNumber();
    
    // Calculate totals - handle discount if present
    // Frontend sends: subtotal (before discount), discount, shipping, and total (after discount but may not include shipping)
    // Regional pricing from shipping country (continent / country multipliers)
    const deliveryCountry = formFieldText(formData, 'country');
    const orderCurrency = selectedCurrency || cartData.currency || cartData.converted_currency || 'RWF';
    const { multiplier: pricingMultiplier } = await resolveOrderPricingMultiplier({
      country: deliveryCountry,
      currency: orderCurrency,
    });
    const baseSubtotal = Number(cartData.subtotal || cartData.total || 0);
    const subtotal = applyRegionalPrice(baseSubtotal, pricingMultiplier);
    const discount = Number(cartData.discount || 0);
    const adjustedDiscount = applyRegionalPrice(discount, pricingMultiplier);
    const { fee: resolvedShipping } = await resolveDeliveryFee({
      country: deliveryCountry,
      subtotal,
    });
    const shipping = resolvedShipping;
    // Calculate total: subtotal - discount + shipping
    const total = Math.max(0, subtotal - adjustedDiscount + shipping);
    
    // Extract currency conversion data from cartData
    const currency = selectedCurrency || cartData.currency || cartData.converted_currency || 'RWF';
    const convertedCurrency = cartData.converted_currency || (currency !== 'RWF' ? currency : null);
    const convertedSubtotal = cartData.converted_subtotal ? Number(cartData.converted_subtotal) : null;
    const convertedShipping = cartData.converted_shipping ? Number(cartData.converted_shipping) : null;
    const convertedDiscount = cartData.converted_discount ? Number(cartData.converted_discount) : null;
    const convertedTotal = cartData.converted_total ? Number(cartData.converted_total) : null;
    
    // Validate totals
    if (isNaN(subtotal) || isNaN(shipping) || isNaN(adjustedDiscount) || isNaN(total)) {
      await connection.rollback();
      return res.status(400).json({
        success: false,
        message: 'Invalid order totals. Please check your cart data.'
      });
    }
    
    if (total <= 0) {
      await connection.rollback();
      return res.status(400).json({
        success: false,
        message: 'Order total must be greater than zero.'
      });
    }

    // Create order
    // Use the verified user ID from database (already checked above)
    const [orderResult] = await connection.execute(`
      INSERT INTO orders (
        user_id, order_number, payment_method, subtotal, shipping, total, currency,
        converted_currency, converted_subtotal, converted_shipping, converted_discount, converted_total,
        customer_first_name, customer_last_name, customer_email, customer_phone,
        shipping_address, shipping_city, shipping_state, shipping_country, shipping_postal_code,
        billing_address, billing_city, billing_state, billing_country, billing_postal_code
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `, [
      user.id, // Use verified user ID from database check above
      orderNumber,
      paymentMethod,
      subtotal,
      shipping,
      total,
      currency, // Store selected currency
      convertedCurrency, // Store converted currency (null if RWF)
      convertedSubtotal, // Store converted subtotal
      convertedShipping, // Store converted shipping
      convertedDiscount, // Store converted discount
      convertedTotal, // Store converted total
      formData.firstName,
      formData.lastName,
      formData.email,
      formData.phone ? normalizeRwandaPhone(formData.phone) : formData.phone,
      formData.address,
      formData.city,
      formData.state,
      formFieldText(formData, 'country'),
      formData.postalCode,
      formData.sameAddress ? formData.address : formData.billingAddress || formData.address,
      formData.sameAddress ? formData.city : formData.billingCity || formData.city,
      formData.sameAddress ? formData.state : formData.billingState || formData.state,
      formData.sameAddress
        ? formFieldText(formData, 'country')
        : formFieldText(formData, 'billingCountry') || formFieldText(formData, 'country'),
      formData.sameAddress ? formData.postalCode : formData.billingPostalCode || formData.postalCode
    ]);

    const orderId = orderResult.insertId;

    // Create order items
    if (cartData.items && cartData.items.length > 0) {
      for (const item of cartData.items) {
        let itemName = item.name || item.product_name || 'Product';
        let itemPrice = Number(item.price || item.unit_price || 0);
        let itemQuantity = Number(item.quantity || 1);
        let itemDescription = item.description || item.product_description || '';
        let itemImage = item.image || item.product_image || '';
        let itemMaterial = item.material || '';
        let itemSize = item.size || '';
        let itemWashable = item.washable !== false;
        
        // If item has an ID, check if it's a gallery item (from gallery table)
        // Fetch gallery item details to ensure we have correct information
        const itemId = item.id || item.product_id;
        if (itemId) {
          // Check if it's a gallery item (not in products table)
          try {
            // First check if it exists in products table
            const [productRows] = await connection.execute(
              'SELECT id FROM products WHERE id = ?',
              [itemId]
            );
            
            // If not in products, check if it's in gallery
            if (productRows.length === 0) {
              const [galleryRows] = await connection.execute(
                'SELECT * FROM gallery WHERE id = ?',
                [itemId]
              );
              
              if (galleryRows.length > 0) {
                const galleryItem = galleryRows[0];
                // Use gallery item data to ensure accuracy
                itemName = galleryItem.title || itemName || 'Artwork';
                itemPrice = Number(galleryItem.price) || itemPrice || 0;
                itemDescription = galleryItem.description || itemDescription || '';
                // Use frontimage from gallery if available
                if (galleryItem.frontimage) {
                  itemImage = `https://backend.guzekustomz.com/galleryImage/${galleryItem.frontimage}`;
                } else if (!itemImage) {
                  itemImage = '';
                }
                itemMaterial = galleryItem.medium_description || galleryItem.material || itemMaterial || '';
                console.log(`✅ Fetched gallery item details for order item: ${galleryItem.title} (ID: ${itemId})`);
              }
            }
          } catch (galleryError) {
            // If gallery fetch fails, continue with provided data
            console.warn(`⚠️ Could not fetch gallery item ${itemId}, using provided data:`, galleryError.message);
          }
        }
        
        itemPrice = applyRegionalPrice(itemPrice, pricingMultiplier);
        
        // Validate item data
        if (!itemName || itemPrice <= 0 || itemQuantity <= 0) {
          console.error('Invalid item data:', item);
          throw new Error(`Invalid item data: ${JSON.stringify(item)}`);
        }
        
        // Extract currency conversion data for item
        const itemConvertedCurrency = item.converted_currency || item.currency || convertedCurrency;
        const itemConvertedUnitPrice = item.converted_price || item.converted_unit_price ? Number(item.converted_price || item.converted_unit_price) : null;
        const itemConvertedTotal = item.converted_total || item.converted_total_price ? Number(item.converted_total || item.converted_total_price) : null;
        
        await connection.execute(`
          INSERT INTO order_items (
            order_id, product_id, product_name, product_description, product_image,
            quantity, unit_price, total_price, material, size, washable,
            converted_currency, converted_unit_price, converted_total_price
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `, [
          orderId,
          itemId || null, // Use itemId (could be gallery item ID)
          itemName,
          itemDescription,
          itemImage,
          itemQuantity,
          itemPrice,
          itemPrice * itemQuantity,
          itemMaterial,
          itemSize,
          itemWashable ? 1 : 0,
          itemConvertedCurrency, // Store converted currency for item
          itemConvertedUnitPrice, // Store converted unit price
          itemConvertedTotal // Store converted total price
        ]);
      }
    } else {
      throw new Error('Order must contain at least one item');
    }

    // Get the complete order with items (including currency conversion fields)
    const [orderRows] = await connection.execute(`
      SELECT o.*, 
        GROUP_CONCAT(
          CONCAT(oi.id, '|', oi.product_name, '|', oi.product_description, '|', 
            COALESCE(NULLIF(oi.product_image, ''), p.frontimage, ''), '|', 
            oi.quantity, '|', oi.unit_price, '|', oi.total_price, '|', 
            oi.material, '|', oi.size, '|', oi.washable, '|',
            COALESCE(oi.converted_currency, ''), '|',
            COALESCE(oi.converted_unit_price, ''), '|',
            COALESCE(oi.converted_total_price, ''))
          SEPARATOR '||'
        ) as items
      FROM orders o
      LEFT JOIN order_items oi ON o.id = oi.order_id
      LEFT JOIN products p ON oi.product_id = p.id
      WHERE o.id = ?
      GROUP BY o.id
    `, [orderId]);

    const order = orderRows[0];
    
    // Parse items (including currency conversion data)
    const orderItems = order.items ? order.items.split('||').map(item => {
      const parts = item.split('|');
      const [itemId, name, description, image, quantity, unitPrice, totalPrice, material, size, washable, convertedCurrency, convertedUnitPrice, convertedTotalPrice] = parts;
      return {
        id: parseInt(itemId) || null,
        name,
        product_name: name,
        product_description: description || '',
        product_image: image || '',
        description: description || '',
        quantity: parseInt(quantity),
        price: parseFloat(unitPrice),
        unit_price: parseFloat(unitPrice),
        total: parseFloat(totalPrice),
        total_price: parseFloat(totalPrice),
        material: material || '',
        size: size || '',
        washable: washable === '1',
        // Currency conversion data
        converted_currency: convertedCurrency || null,
        converted_price: convertedUnitPrice ? parseFloat(convertedUnitPrice) : null,
        converted_unit_price: convertedUnitPrice ? parseFloat(convertedUnitPrice) : null,
        converted_total: convertedTotalPrice ? parseFloat(convertedTotalPrice) : null,
        converted_total_price: convertedTotalPrice ? parseFloat(convertedTotalPrice) : null
      };
    }) : [];

    await connection.commit();

    // Clear cart for authenticated user (use verified user ID from database)
    try {
      const cartResult = await clearCartByUserId(user.id);
      if (cartResult.success) {
        console.log(`Cart cleared for user ${user.id}, removed ${cartResult.affectedRows} items`);
      } else {
        console.error('Failed to clear cart:', cartResult.error);
      }
    } catch (cartError) {
      console.error('Error clearing cart after order creation:', cartError);
      // Don't fail the order if cart clearing fails
    }

    // Online card/mobile payments: emails only after XentriPay confirms success
    const deferEmailsUntilPaid = paymentMethod === 'card' || paymentMethod === 'mobile';

    if (!deferEmailsUntilPaid) {
    // Send confirmation email to customer asynchronously (don't wait for it)
    sendOrderConfirmationEmail({
        orderNumber: order.order_number,
        customerName: `${order.customer_first_name} ${order.customer_last_name}`,
        customerEmail: order.customer_email,
        total: order.total,
        items: orderItems,
        shippingAddress: {
          address: order.shipping_address,
          city: order.shipping_city,
          state: order.shipping_state,
          country: order.shipping_country,
          postalCode: order.shipping_postal_code
        },
        selectedCurrency: order.converted_currency || order.currency || 'RWF',
        paymentStatus: order.payment_status || 'pending',
    })
      .then(async (result) => {
        if (result.success) {
          console.log(`✅ Confirmation email sent to customer for order ${order.order_number}`);
      // Log email sent
          try {
            await pool.execute(`
        INSERT INTO order_emails (order_id, email_type, status)
        VALUES (?, 'confirmation', 'sent')
      `, [orderId]);
          } catch (err) {
            console.error('Error logging email:', err);
          }
        } else {
          console.error(`❌ Failed to send confirmation email:`, result.error);
          // Log email failure
          try {
            await pool.execute(`
              INSERT INTO order_emails (order_id, email_type, status, error_message)
              VALUES (?, 'confirmation', 'failed', ?)
            `, [orderId, result.error]);
          } catch (err) {
            console.error('Error logging email failure:', err);
          }
        }
      })
      .catch(async (emailError) => {
      console.error('Failed to send confirmation email:', emailError);
      // Log email failure
        try {
          await pool.execute(`
        INSERT INTO order_emails (order_id, email_type, status, error_message)
        VALUES (?, 'confirmation', 'failed', ?)
      `, [orderId, emailError.message]);
        } catch (err) {
          console.error('Error logging email failure:', err);
        }
      });

    // Send admin notification email asynchronously (don't wait for it)
    sendAdminOrderNotificationEmail({
      orderNumber: order.order_number,
      customerName: `${order.customer_first_name} ${order.customer_last_name}`,
      customerEmail: order.customer_email,
      customerPhone: order.customer_phone || null,
      total: parseFloat(order.total) || 0,
      subtotal: parseFloat(order.subtotal) || 0,
      shipping: parseFloat(order.shipping) || 0,
      items: orderItems,
      shippingAddress: {
        address: order.shipping_address,
        city: order.shipping_city,
        state: order.shipping_state,
        country: order.shipping_country,
        postalCode: order.shipping_postal_code
      },
      paymentMethod: order.payment_method,
      status: order.status || 'pending',
      paymentStatus: order.payment_status || 'pending'
    })
      .then(result => {
        if (result.success) {
          console.log(`✅ Admin notification email sent for order ${order.order_number}`);
        } else {
          console.error(`❌ Failed to send admin notification email:`, result.error);
        }
      })
      .catch(error => {
        console.error(`❌ Error sending admin notification email:`, error);
      });
    }

    // If payment status is 'paid', send paid receipt email
    if (order.payment_status === 'paid') {
      try {
        const emailResult = await sendPaidReceiptEmail({
          orderNumber: order.order_number,
          customerName: `${order.customer_first_name} ${order.customer_last_name}`,
          customerEmail: order.customer_email,
          customerPhone: order.customer_phone || null,
          total: parseFloat(order.total) || 0,
          subtotal: parseFloat(order.subtotal) || 0,
          shipping: parseFloat(order.shipping) || 0,
          currency: order.currency || 'RWF',
          items: orderItems,
          shippingAddress: {
            address: order.shipping_address,
            city: order.shipping_city,
            state: order.shipping_state,
            country: order.shipping_country,
            postalCode: order.shipping_postal_code
          },
          selectedCurrency: order.converted_currency || order.currency || 'RWF',
          paymentMethod: order.payment_method
        });

        if (emailResult.success) {
          // Log paid receipt email sent
          await connection.execute(`
            INSERT INTO order_emails (order_id, email_type, status)
            VALUES (?, 'paid_receipt', 'sent')
          `, [orderId]);
          console.log(`Paid receipt email sent for order ${order.order_number}`);
        } else {
          // Log email failure
          await connection.execute(`
            INSERT INTO order_emails (order_id, email_type, status, error_message)
            VALUES (?, 'paid_receipt', 'failed', ?)
          `, [orderId, emailResult.error]);
          console.error('Failed to send paid receipt email:', emailResult.error);
        }
      } catch (paidEmailError) {
        console.error('Error sending paid receipt email:', paidEmailError);
        // Log email failure
        await connection.execute(`
          INSERT INTO order_emails (order_id, email_type, status, error_message)
          VALUES (?, 'paid_receipt', 'failed', ?)
        `, [orderId, paidEmailError.message]);
      }
    }

    // Calculate total items count
    const totalItemsCount = orderItems.reduce((sum, item) => sum + (item.quantity || 0), 0);

    if (order.user_id) {
      notifyOrderPlaced(order.user_id, {
        id: orderId,
        order_number: order.order_number,
      }).catch(() => {});
    }

    res.status(201).json({
      success: true,
      message: 'Order created successfully',
      order: {
        id: orderId,
        orderNumber: order.order_number,
        status: order.status,
        total: order.total,
        items: orderItems,
        order_items: orderItems,
        total_items_count: totalItemsCount
      }
    });

  } catch (error) {
    if (connection) {
      try {
    await connection.rollback();
      } catch (rollbackError) {
        console.error('Error during rollback:', rollbackError);
      }
    }
    console.error('❌ Error creating order:', error);
    console.error('Error stack:', error.stack);
    console.error('Request body:', JSON.stringify({
      paymentMethod: req.body?.paymentMethod,
      hasFormData: !!req.body?.formData,
      hasCartData: !!req.body?.cartData,
      cartDataItemsCount: req.body?.cartData?.items?.length || 0,
      formDataFields: req.body?.formData ? Object.keys(req.body.formData) : []
    }, null, 2));
    
    // Check for specific database errors
    let errorMessage = 'Failed to create order';
    let errorDetails = error.message;
    
    if (error.code === 'ER_TRUNCATED_WRONG_VALUE_FOR_FIELD' || error.message.includes('ENUM')) {
      errorMessage = 'Invalid payment method. Please contact support.';
      errorDetails = 'The payment method "whatsapp_assisted" is not supported. Database needs to be updated.';
      console.error('⚠️ ENUM Error: Payment method ENUM may not include "whatsapp_assisted"');
      console.error('💡 Solution: Run the SQL migration: ALTER TABLE orders MODIFY COLUMN payment_method ENUM(\'card\', \'mobile\', \'crypto\', \'whatsapp_assisted\') NOT NULL;');
    } else if (error.code === 'ER_NO_REFERENCED_ROW_2' || error.code === 'ER_NO_REFERENCED_ROW') {
      // Check if this is a user-related foreign key error
      if (error.message && (error.message.includes('user') || error.message.includes('users'))) {
        errorMessage = 'Your account was not found. Please log out and log in again.';
        errorDetails = 'The user ID from your session does not exist in the database. This may happen if your account was deleted.';
        console.error('⚠️ Foreign Key Error: User ID does not exist in users table');
        console.error(`💡 User ID from token: ${req.user?.id}`);
        console.error('💡 Solution: User needs to log out and log in again, or user account needs to be created/restored.');
        // Return 401 for user-related foreign key errors (authentication issue)
        return res.status(401).json({
          success: false,
          message: errorMessage,
          error: errorDetails,
          errorCode: 'USER_NOT_FOUND',
          requiresReauth: true
        });
      } else {
        // Other foreign key errors (product, etc.) - return 400
        errorMessage = 'Invalid item reference. Please refresh and try again.';
        errorDetails = error.message;
        return res.status(400).json({
          success: false,
          message: errorMessage,
          error: errorDetails,
          errorCode: error.code
        });
      }
    } else if (error.code === 'ER_NO_SUCH_TABLE') {
      errorMessage = 'Database table not found. Please contact support.';
      errorDetails = error.message;
    } else if (error.code === 'ER_DUP_ENTRY') {
      errorMessage = 'Order number already exists. Please try again.';
      errorDetails = error.message;
    } else if (error.code === 'ER_BAD_FIELD_ERROR') {
      errorMessage = 'Database schema error. Please contact support.';
      errorDetails = error.message;
    }
    
    res.status(500).json({
      success: false,
      message: errorMessage,
      error: errorDetails,
      errorCode: error.code,
      details: process.env.NODE_ENV === 'development' ? error.stack : undefined
    });
  } finally {
    if (connection) {
    connection.release();
    }
  }
}

// Get orders by user ID
export async function getOrdersByUserId(req, res) {
  try {
    const userId = req.user?.id;
    if (!userId) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required'
      });
    }

    const [orders] = await pool.execute(`
      SELECT 
        o.id, o.user_id, o.order_number, o.status, o.payment_method, o.payment_status,
        o.subtotal, o.shipping, o.total, o.currency,
        o.customer_first_name, o.customer_last_name, o.customer_email, o.customer_phone,
        o.shipping_address, o.shipping_city, o.shipping_state, o.shipping_country, o.shipping_postal_code,
        o.billing_address, o.billing_city, o.billing_state, o.billing_country, o.billing_postal_code,
        o.created_at, o.updated_at,
        GROUP_CONCAT(
          CONCAT(oi.id, '|', oi.product_name, '|', oi.product_description, '|', 
            COALESCE(NULLIF(oi.product_image, ''), p.frontimage, ''), '|', 
            oi.quantity, '|', oi.unit_price, '|', oi.total_price, '|', 
            oi.material, '|', oi.size, '|', oi.washable)
          SEPARATOR '||'
        ) as items,
        COALESCE(SUM(oi.quantity), 0) as total_items_count
      FROM orders o
      LEFT JOIN order_items oi ON o.id = oi.order_id
      LEFT JOIN products p ON oi.product_id = p.id
      WHERE o.user_id = ? 
      GROUP BY o.id
      ORDER BY o.created_at DESC
    `, [userId]);

    // Parse items for each order
    const ordersWithItems = orders.map(order => {
      const orderItems = order.items ? order.items.split('||').map(item => {
        const [itemId, name, description, image, quantity, unitPrice, totalPrice, material, size, washable] = item.split('|');
        return {
          id: parseInt(itemId),
          product_name: name,
          product_description: description,
          product_image: image,
          quantity: parseInt(quantity),
          unit_price: parseFloat(unitPrice),
          total_price: parseFloat(totalPrice),
          price: parseFloat(unitPrice),
          material,
          size,
          washable: washable === '1'
        };
      }) : [];

      return {
        ...order,
        order_items: orderItems,
        items: orderItems,
        total_items_count: parseInt(order.total_items_count) || 0
      };
    });

    res.json({
      success: true,
      orders: ordersWithItems
    });
  } catch (error) {
    console.error('Error fetching orders by user ID:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch orders',
      error: error.message
    });
  }
}

// Get order by ID
export async function getOrderById(req, res) {
  try {
    const { id } = req.params;
    const userId = req.user?.id;
    
    if (!userId) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required'
      });
    }
    
    const [orderRows] = await pool.execute(`
      SELECT o.*, 
        GROUP_CONCAT(
          CONCAT(oi.id, '|', oi.product_name, '|', oi.product_description, '|', 
            COALESCE(NULLIF(oi.product_image, ''), p.frontimage, ''), '|', 
            oi.quantity, '|', oi.unit_price, '|', oi.total_price, '|', 
            oi.material, '|', oi.size, '|', oi.washable, '|',
            COALESCE(oi.converted_currency, ''), '|',
            COALESCE(oi.converted_unit_price, ''), '|',
            COALESCE(oi.converted_total_price, ''))
          SEPARATOR '||'
        ) as items
      FROM orders o
      LEFT JOIN order_items oi ON o.id = oi.order_id
      LEFT JOIN products p ON oi.product_id = p.id
      WHERE o.id = ? AND o.user_id = ?
      GROUP BY o.id
    `, [id, userId]);

    if (orderRows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Order not found'
      });
    }

    const order = orderRows[0];
    
    // Parse items (including currency conversion data)
    const orderItems = order.items ? order.items.split('||').map(item => {
      const parts = item.split('|');
      const [itemId, name, description, image, quantity, unitPrice, totalPrice, material, size, washable, convertedCurrency, convertedUnitPrice, convertedTotalPrice] = parts;
      return {
        id: parseInt(itemId) || null,
        name,
        product_name: name,
        product_description: description || '',
        product_image: image || '',
        description: description || '',
        quantity: parseInt(quantity),
        price: parseFloat(unitPrice),
        unit_price: parseFloat(unitPrice),
        total: parseFloat(totalPrice),
        total_price: parseFloat(totalPrice),
        material: material || '',
        size: size || '',
        washable: washable === '1',
        // Currency conversion data
        converted_currency: convertedCurrency || null,
        converted_price: convertedUnitPrice ? parseFloat(convertedUnitPrice) : null,
        converted_unit_price: convertedUnitPrice ? parseFloat(convertedUnitPrice) : null,
        converted_total: convertedTotalPrice ? parseFloat(convertedTotalPrice) : null,
        converted_total_price: convertedTotalPrice ? parseFloat(convertedTotalPrice) : null
      };
    }) : [];

    // Calculate total items count
    const totalItemsCount = orderItems.reduce((sum, item) => sum + (item.quantity || 0), 0);

    res.json({
      success: true,
      order: {
        ...order,
        items: orderItems,
        order_items: orderItems,
        total_items_count: totalItemsCount
      }
    });

  } catch (error) {
    console.error('Error fetching order:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch order',
      error: error.message
    });
  }
}

// Get user's orders
export async function getUserOrders(req, res) {
  try {
    const userId = req.user?.id;
    
    if (!userId) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required'
      });
    }

    const [orders] = await pool.execute(`
      SELECT 
        o.id, o.order_number, o.status, o.payment_status, o.total, o.currency,
        o.subtotal, o.shipping, o.created_at, o.updated_at,
        o.converted_currency, o.converted_subtotal, o.converted_shipping, 
        o.converted_discount, o.converted_total,
        GROUP_CONCAT(
          CONCAT(oi.id, '|', oi.product_name, '|', oi.product_description, '|', 
            COALESCE(NULLIF(oi.product_image, ''), p.frontimage, ''), '|', 
            oi.quantity, '|', oi.unit_price, '|', oi.total_price, '|', 
            oi.material, '|', oi.size, '|', oi.washable, '|',
            COALESCE(oi.converted_currency, ''), '|',
            COALESCE(oi.converted_unit_price, ''), '|',
            COALESCE(oi.converted_total_price, ''))
          SEPARATOR '||'
        ) as items,
        COALESCE(SUM(oi.quantity), 0) as total_items_count
      FROM orders o
      LEFT JOIN order_items oi ON o.id = oi.order_id
      LEFT JOIN products p ON oi.product_id = p.id
      WHERE o.user_id = ?
      GROUP BY o.id
      ORDER BY o.created_at DESC
    `, [userId]);

    // Parse items for each order (including currency conversion data)
    const ordersWithItems = orders.map(order => {
      const orderItems = order.items ? order.items.split('||').map(item => {
        const parts = item.split('|');
        const [itemId, name, description, image, quantity, unitPrice, totalPrice, material, size, washable, convertedCurrency, convertedUnitPrice, convertedTotalPrice] = parts;
        return {
          id: parseInt(itemId),
          product_name: name,
          product_description: description,
          product_image: image,
          quantity: parseInt(quantity),
          unit_price: parseFloat(unitPrice),
          total_price: parseFloat(totalPrice),
          price: parseFloat(unitPrice),
          material,
          size,
          washable: washable === '1',
          // Currency conversion data
          converted_currency: convertedCurrency || null,
          converted_price: convertedUnitPrice ? parseFloat(convertedUnitPrice) : null,
          converted_unit_price: convertedUnitPrice ? parseFloat(convertedUnitPrice) : null,
          converted_total: convertedTotalPrice ? parseFloat(convertedTotalPrice) : null,
          converted_total_price: convertedTotalPrice ? parseFloat(convertedTotalPrice) : null
        };
      }) : [];

      return {
        ...order,
        order_items: orderItems,
        items: orderItems,
        total_items_count: parseInt(order.total_items_count) || 0
      };
    });

    res.json({
      success: true,
      orders: ordersWithItems
    });

  } catch (error) {
    console.error('Error fetching user orders:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch orders',
      error: error.message
    });
  }
}

// Update order status
export async function updateOrderStatus(req, res) {
  try {
    const { id } = req.params;
    const { status, paymentStatus } = req.body;

    // Get existing order to check for status changes (including currency conversion fields)
    const [existingOrderRows] = await pool.execute(`
      SELECT o.*, 
        GROUP_CONCAT(
          CONCAT(oi.product_name, '|', oi.quantity, '|', oi.unit_price, '|', oi.total_price, '|', oi.material, '|', oi.size, '|', oi.washable, '|',
            COALESCE(oi.converted_currency, ''), '|',
            COALESCE(oi.converted_unit_price, ''), '|',
            COALESCE(oi.converted_total_price, ''))
          SEPARATOR '||'
        ) as items
      FROM orders o
      LEFT JOIN order_items oi ON o.id = oi.order_id
      WHERE o.id = ?
      GROUP BY o.id
    `, [id]);

    if (existingOrderRows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Order not found'
      });
    }

    const existingOrder = existingOrderRows[0];
    const oldStatus = existingOrder.status;
    const oldPaymentStatus = existingOrder.payment_status;

    const updateFields = [];
    const updateValues = [];

    if (status) {
      updateFields.push('status = ?');
      updateValues.push(status);
    }

    if (paymentStatus) {
      updateFields.push('payment_status = ?');
      updateValues.push(paymentStatus);
    }

    if (updateFields.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'No fields to update'
      });
    }

    updateValues.push(id);

    await pool.execute(`
      UPDATE orders 
      SET ${updateFields.join(', ')}, updated_at = NOW()
      WHERE id = ?
    `, updateValues);

    // Get updated order with items for email (including currency conversion fields)
    const [updatedOrderRows] = await pool.execute(`
      SELECT o.*, 
        GROUP_CONCAT(
          CONCAT(oi.product_name, '|', oi.quantity, '|', oi.unit_price, '|', oi.total_price, '|', oi.material, '|', oi.size, '|', oi.washable, '|',
            COALESCE(oi.converted_currency, ''), '|',
            COALESCE(oi.converted_unit_price, ''), '|',
            COALESCE(oi.converted_total_price, ''))
          SEPARATOR '||'
        ) as items
      FROM orders o
      LEFT JOIN order_items oi ON o.id = oi.order_id
      WHERE o.id = ?
      GROUP BY o.id
    `, [id]);

    const updatedOrder = updatedOrderRows[0];
    
    // Parse items for email (including currency conversion data)
    const orderItems = updatedOrder.items ? updatedOrder.items.split('||').map(item => {
      const parts = item.split('|');
      const [name, quantity, unitPrice, totalPrice, material, size, washable, convertedCurrency, convertedUnitPrice, convertedTotalPrice] = parts;
      return {
        name,
        product_name: name,
        quantity: parseInt(quantity),
        price: parseFloat(unitPrice),
        unit_price: parseFloat(unitPrice),
        total: parseFloat(totalPrice),
        material,
        size,
        washable: washable === '1',
        // Currency conversion data
        converted_currency: convertedCurrency || null,
        converted_price: convertedUnitPrice ? parseFloat(convertedUnitPrice) : null,
        converted_unit_price: convertedUnitPrice ? parseFloat(convertedUnitPrice) : null,
        converted_total: convertedTotalPrice ? parseFloat(convertedTotalPrice) : null,
        converted_total_price: convertedTotalPrice ? parseFloat(convertedTotalPrice) : null
      };
    }) : [];

    // Send status change email if order status changed
    if (status && status !== oldStatus) {
      sendOrderStatusChangeEmail({
        orderNumber: updatedOrder.order_number,
        customerName: `${updatedOrder.customer_first_name} ${updatedOrder.customer_last_name}`,
        customerEmail: updatedOrder.customer_email,
        total: parseFloat(updatedOrder.total) || 0,
        currency: updatedOrder.currency || 'RWF',
        items: orderItems,
        shippingAddress: {
          address: updatedOrder.shipping_address,
          city: updatedOrder.shipping_city,
          state: updatedOrder.shipping_state,
          country: updatedOrder.shipping_country,
          postalCode: updatedOrder.shipping_postal_code
        },
        selectedCurrency: updatedOrder.converted_currency || updatedOrder.currency || 'RWF',
        converted_total: updatedOrder.converted_total || null,
        converted_subtotal: updatedOrder.converted_subtotal || null,
        converted_shipping: updatedOrder.converted_shipping || null
      }, oldStatus, status)
        .then(result => {
          if (result.success) {
            console.log(`✅ Order status change email sent for order ${updatedOrder.order_number} (${oldStatus} → ${status})`);
          } else {
            console.error(`❌ Failed to send order status change email:`, result.error);
          }
        })
        .catch(error => {
          console.error(`❌ Error sending order status change email:`, error);
        });

      if (updatedOrder.user_id) {
        notifyOrderStatusChange(updatedOrder.user_id, updatedOrder, oldStatus, status).catch(() => {});
      }
    }

    // Send payment status change email if payment status changed
    if (paymentStatus && paymentStatus !== oldPaymentStatus) {
      sendPaymentStatusChangeEmail({
        orderNumber: updatedOrder.order_number,
        customerName: `${updatedOrder.customer_first_name} ${updatedOrder.customer_last_name}`,
        customerEmail: updatedOrder.customer_email,
        total: parseFloat(updatedOrder.total) || 0,
        currency: updatedOrder.currency || 'RWF',
        selectedCurrency: updatedOrder.converted_currency || updatedOrder.currency || 'RWF',
        converted_total: updatedOrder.converted_total || null
      }, oldPaymentStatus, paymentStatus)
        .then(result => {
          if (result.success) {
            console.log(`✅ Payment status change email sent for order ${updatedOrder.order_number} (${oldPaymentStatus} → ${paymentStatus})`);
          } else {
            console.error(`❌ Failed to send payment status change email:`, result.error);
          }
        })
        .catch(error => {
          console.error(`❌ Error sending payment status change email:`, error);
        });

      if (updatedOrder.user_id) {
        notifyOrderPaymentChange(
          updatedOrder.user_id,
          updatedOrder,
          oldPaymentStatus,
          paymentStatus
        ).catch(() => {});
      }
    }

    res.json({
      success: true,
      message: 'Order status updated successfully'
    });

  } catch (error) {
    console.error('Error updating order status:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update order status',
      error: error.message
    });
  }
}

// Send invoice email
export async function sendInvoice(req, res) {
  try {
    const { orderId } = req.params;

    // Get order details (including currency conversion fields)
    const [orderRows] = await pool.execute(`
      SELECT o.*, 
        GROUP_CONCAT(
          CONCAT(oi.product_name, '|', oi.quantity, '|', oi.unit_price, '|', oi.total_price, '|', oi.material, '|', oi.size, '|', oi.washable, '|',
            COALESCE(oi.converted_currency, ''), '|',
            COALESCE(oi.converted_unit_price, ''), '|',
            COALESCE(oi.converted_total_price, ''))
          SEPARATOR '||'
        ) as items
      FROM orders o
      LEFT JOIN order_items oi ON o.id = oi.order_id
      WHERE o.id = ?
      GROUP BY o.id
    `, [orderId]);

    if (orderRows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Order not found'
      });
    }

    const order = orderRows[0];
    
    // Parse items (including currency conversion data)
    const orderItems = order.items ? order.items.split('||').map(item => {
      const parts = item.split('|');
      const [name, quantity, unitPrice, totalPrice, material, size, washable, convertedCurrency, convertedUnitPrice, convertedTotalPrice] = parts;
      return {
        name,
        quantity: parseInt(quantity),
        price: parseFloat(unitPrice),
        total: parseFloat(totalPrice),
        material,
        size,
        washable: washable === '1',
        // Currency conversion data
        converted_currency: convertedCurrency || null,
        converted_price: convertedUnitPrice ? parseFloat(convertedUnitPrice) : null,
        converted_unit_price: convertedUnitPrice ? parseFloat(convertedUnitPrice) : null,
        converted_total: convertedTotalPrice ? parseFloat(convertedTotalPrice) : null,
        converted_total_price: convertedTotalPrice ? parseFloat(convertedTotalPrice) : null
      };
    }) : [];

    // Send invoice email
    await sendInvoiceEmail({
      orderNumber: order.order_number,
      customerName: `${order.customer_first_name} ${order.customer_last_name}`,
      customerEmail: order.customer_email,
      total: parseFloat(order.total) || 0,
      currency: order.currency || 'RWF',
      items: orderItems,
      shippingAddress: {
        address: order.shipping_address,
        city: order.shipping_city,
        state: order.shipping_state,
        country: order.shipping_country,
        postalCode: order.shipping_postal_code
      },
      selectedCurrency: order.converted_currency || order.currency || 'RWF',
      converted_total: order.converted_total || null,
      converted_subtotal: order.converted_subtotal || null,
      converted_shipping: order.converted_shipping || null
    });

    // Log email sent
    await pool.execute(`
      INSERT INTO order_emails (order_id, email_type, status)
      VALUES (?, 'invoice', 'sent')
    `, [orderId]);

    res.json({
      success: true,
      message: 'Invoice sent successfully'
    });

  } catch (error) {
    console.error('Error sending invoice:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to send invoice',
      error: error.message
    });
  }
}

// Get order by ID for admin (with items)
export async function getOrderByIdAdmin(req, res) {
  try {
    const { id } = req.params;
    
    const [orderRows] = await pool.execute(`
      SELECT o.*, 
        GROUP_CONCAT(
          CONCAT(oi.id, '|', oi.product_name, '|', oi.product_description, '|', 
            COALESCE(NULLIF(oi.product_image, ''), p.frontimage, ''), '|', 
            oi.quantity, '|', oi.unit_price, '|', oi.total_price, '|', 
            oi.material, '|', oi.size, '|', oi.washable, '|',
            COALESCE(oi.converted_currency, ''), '|',
            COALESCE(oi.converted_unit_price, ''), '|',
            COALESCE(oi.converted_total_price, ''))
          SEPARATOR '||'
        ) as items
      FROM orders o
      LEFT JOIN order_items oi ON o.id = oi.order_id
      LEFT JOIN products p ON oi.product_id = p.id
      WHERE o.id = ?
      GROUP BY o.id
    `, [id]);

    if (orderRows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Order not found'
      });
    }

    const order = orderRows[0];
    
    // Parse items (including currency conversion data)
    const orderItems = order.items ? order.items.split('||').map(item => {
      const parts = item.split('|');
      const [itemId, name, description, image, quantity, unitPrice, totalPrice, material, size, washable, convertedCurrency, convertedUnitPrice, convertedTotalPrice] = parts;
      return {
        id: parseInt(itemId),
        product_name: name,
        product_description: description,
        product_image: image,
        quantity: parseInt(quantity),
        unit_price: parseFloat(unitPrice),
        total_price: parseFloat(totalPrice),
        price: parseFloat(unitPrice),
        material,
        size,
        washable: washable === '1',
        // Currency conversion data
        converted_currency: convertedCurrency || null,
        converted_price: convertedUnitPrice ? parseFloat(convertedUnitPrice) : null,
        converted_unit_price: convertedUnitPrice ? parseFloat(convertedUnitPrice) : null,
        converted_total: convertedTotalPrice ? parseFloat(convertedTotalPrice) : null,
        converted_total_price: convertedTotalPrice ? parseFloat(convertedTotalPrice) : null
      };
    }) : [];

    // Calculate total items count
    const totalItemsCount = orderItems.reduce((sum, item) => sum + (item.quantity || 0), 0);

    res.json({
      success: true,
      order: {
        ...order,
        order_items: orderItems,
        items: orderItems,
        total_items_count: totalItemsCount
      }
    });

  } catch (error) {
    console.error('Error fetching order for admin:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch order',
      error: error.message
    });
  }
}

// Get all orders (admin only)
export async function getAllOrders(req, res) {
  try {
    const { page = 1, limit = 20, status, payment_status, search } = req.query;
    const offset = (page - 1) * limit;

    let whereClause = '1=1';
    const queryParams = [];

    // Add filters
    if (status) {
      whereClause += ' AND o.status = ?';
      queryParams.push(status);
    }

    if (payment_status) {
      whereClause += ' AND o.payment_status = ?';
      queryParams.push(payment_status);
    }

    if (search) {
      whereClause += ' AND (o.order_number LIKE ? OR o.customer_first_name LIKE ? OR o.customer_last_name LIKE ? OR o.customer_email LIKE ?)';
      const searchTerm = `%${search}%`;
      queryParams.push(searchTerm, searchTerm, searchTerm, searchTerm);
    }

    // Get orders with user information and items (including currency conversion fields)
    const [orders] = await pool.execute(`
      SELECT 
        o.id, o.user_id, o.order_number, o.status, o.payment_method, o.payment_status,
        o.subtotal, o.shipping, o.total, o.currency,
        o.converted_currency, o.converted_subtotal, o.converted_shipping, 
        o.converted_discount, o.converted_total,
        o.customer_first_name, o.customer_last_name, o.customer_email, o.customer_phone,
        o.shipping_address, o.shipping_city, o.shipping_state, o.shipping_country, o.shipping_postal_code,
        o.billing_address, o.billing_city, o.billing_state, o.billing_country, o.billing_postal_code,
        o.created_at, o.updated_at,
        u.name as user_name, u.email as user_email, u.profile_image,
        GROUP_CONCAT(
          CONCAT(oi.id, '|', oi.product_name, '|', oi.product_description, '|', 
            COALESCE(NULLIF(oi.product_image, ''), p.frontimage, ''), '|', 
            oi.quantity, '|', oi.unit_price, '|', oi.total_price, '|', 
            oi.material, '|', oi.size, '|', oi.washable, '|',
            COALESCE(oi.converted_currency, ''), '|',
            COALESCE(oi.converted_unit_price, ''), '|',
            COALESCE(oi.converted_total_price, ''))
          SEPARATOR '||'
        ) as items,
        COALESCE(SUM(oi.quantity), 0) as total_items_count
      FROM orders o
      LEFT JOIN users u ON o.user_id = u.id
      LEFT JOIN order_items oi ON o.id = oi.order_id
      LEFT JOIN products p ON oi.product_id = p.id
      WHERE ${whereClause}
      GROUP BY o.id
      ORDER BY o.created_at DESC
      LIMIT ? OFFSET ?
    `, [...queryParams, parseInt(limit), parseInt(offset)]);

    // Get total count for pagination
    const [countRows] = await pool.execute(`
      SELECT COUNT(DISTINCT o.id) as total
      FROM orders o
      WHERE ${whereClause}
    `, queryParams);

    const total = countRows[0].total;

    // Parse items for each order (including currency conversion data)
    const ordersWithItems = orders.map(order => {
      const orderItems = order.items ? order.items.split('||').map(item => {
        const parts = item.split('|');
        const [itemId, name, description, image, quantity, unitPrice, totalPrice, material, size, washable, convertedCurrency, convertedUnitPrice, convertedTotalPrice] = parts;
        return {
          id: parseInt(itemId),
          product_name: name,
          product_description: description,
          product_image: image,
          quantity: parseInt(quantity),
          unit_price: parseFloat(unitPrice),
          total_price: parseFloat(totalPrice),
          price: parseFloat(unitPrice),
          material,
          size,
          washable: washable === '1',
          // Currency conversion data
          converted_currency: convertedCurrency || null,
          converted_price: convertedUnitPrice ? parseFloat(convertedUnitPrice) : null,
          converted_unit_price: convertedUnitPrice ? parseFloat(convertedUnitPrice) : null,
          converted_total: convertedTotalPrice ? parseFloat(convertedTotalPrice) : null,
          converted_total_price: convertedTotalPrice ? parseFloat(convertedTotalPrice) : null
        };
      }) : [];

      return {
        ...order,
        order_items: orderItems,
        items: orderItems,
        total_items_count: parseInt(order.total_items_count) || 0
      };
    });

    res.json({
      success: true,
      orders: ordersWithItems,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total: total,
        totalPages: Math.ceil(total / limit)
      }
    });

  } catch (error) {
    console.error('Error fetching all orders:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch orders',
      error: error.message
    });
  }
}

// Update payment status and send paid receipt
export async function updatePaymentStatus(req, res) {
  try {
    const { orderId } = req.params;
    const { payment_status } = req.body;
    
    if (!payment_status) {
      return res.status(400).json({
        success: false,
        message: 'Payment status is required'
      });
    }

    // Get existing order to check for status changes
    const [existingOrderRows] = await pool.execute(`
      SELECT payment_status FROM orders WHERE id = ?
    `, [orderId]);

    if (existingOrderRows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Order not found'
      });
    }

    const oldPaymentStatus = existingOrderRows[0].payment_status;

    // Update payment status
    await pool.execute(`
      UPDATE orders 
      SET payment_status = ?, updated_at = NOW()
      WHERE id = ?
    `, [payment_status, orderId]);

    // Get updated order details for email (including currency conversion fields)
      const [orderRows] = await pool.execute(`
        SELECT o.*, 
          GROUP_CONCAT(
            CONCAT(oi.product_name, '|', oi.quantity, '|', oi.unit_price, '|', oi.total_price, '|', oi.material, '|', oi.size, '|', oi.washable, '|',
              COALESCE(oi.converted_currency, ''), '|',
              COALESCE(oi.converted_unit_price, ''), '|',
              COALESCE(oi.converted_total_price, ''))
            SEPARATOR '||'
          ) as items
        FROM orders o
        LEFT JOIN order_items oi ON o.id = oi.order_id
        WHERE o.id = ?
        GROUP BY o.id
      `, [orderId]);

      if (orderRows.length > 0) {
        const order = orderRows[0];
        
        // Parse items (including currency conversion data)
        const orderItems = order.items ? order.items.split('||').map(item => {
          const parts = item.split('|');
          const [name, quantity, unitPrice, totalPrice, material, size, washable, convertedCurrency, convertedUnitPrice, convertedTotalPrice] = parts;
          return {
            name,
            quantity: parseInt(quantity),
            price: parseFloat(unitPrice),
            total: parseFloat(totalPrice),
            material,
            size,
            washable: washable === '1',
            // Currency conversion data
            converted_currency: convertedCurrency || null,
            converted_price: convertedUnitPrice ? parseFloat(convertedUnitPrice) : null,
            converted_unit_price: convertedUnitPrice ? parseFloat(convertedUnitPrice) : null,
            converted_total: convertedTotalPrice ? parseFloat(convertedTotalPrice) : null,
            converted_total_price: convertedTotalPrice ? parseFloat(convertedTotalPrice) : null
          };
        }) : [];

      // Send payment status change email if status actually changed
      if (payment_status !== oldPaymentStatus) {
        sendPaymentStatusChangeEmail({
          orderNumber: order.order_number,
          customerName: `${order.customer_first_name} ${order.customer_last_name}`,
          customerEmail: order.customer_email,
          total: parseFloat(order.total) || 0,
          currency: order.currency || 'RWF',
          selectedCurrency: order.converted_currency || order.currency || 'RWF',
          converted_total: order.converted_total || null
        }, oldPaymentStatus, payment_status)
          .then(result => {
            if (result.success) {
              console.log(`✅ Payment status change email sent for order ${order.order_number} (${oldPaymentStatus} → ${payment_status})`);
            } else {
              console.error(`❌ Failed to send payment status change email:`, result.error);
            }
          })
          .catch(error => {
            console.error(`❌ Error sending payment status change email:`, error);
          });
      }

      // If payment status is 'paid', send paid receipt email
      if (payment_status === 'paid') {
        sendPaidReceiptEmail({
          orderNumber: order.order_number,
          customerName: `${order.customer_first_name} ${order.customer_last_name}`,
          customerEmail: order.customer_email,
          customerPhone: order.customer_phone || null,
          total: parseFloat(order.total) || 0,
          subtotal: parseFloat(order.subtotal) || 0,
          shipping: parseFloat(order.shipping) || 0,
          currency: order.currency || 'RWF',
          items: orderItems,
          shippingAddress: {
            address: order.shipping_address,
            city: order.shipping_city,
            state: order.shipping_state,
            country: order.shipping_country,
            postalCode: order.shipping_postal_code
          },
          paymentMethod: order.payment_method,
          selectedCurrency: order.converted_currency || order.currency || 'RWF'
        })
          .then(async (emailResult) => {
        if (emailResult.success) {
              console.log(`✅ Paid receipt email sent for order ${order.order_number}`);
          // Log paid receipt email sent
              try {
          await pool.execute(`
            INSERT INTO order_emails (order_id, email_type, status)
            VALUES (?, 'paid_receipt', 'sent')
          `, [orderId]);
              } catch (err) {
                console.error('Error logging email:', err);
              }
        } else {
              console.error(`❌ Failed to send paid receipt email:`, emailResult.error);
          // Log email failure
              try {
          await pool.execute(`
            INSERT INTO order_emails (order_id, email_type, status, error_message)
            VALUES (?, 'paid_receipt', 'failed', ?)
          `, [orderId, emailResult.error]);
              } catch (err) {
                console.error('Error logging email failure:', err);
              }
            }
          })
          .catch(async (error) => {
            console.error('Error sending paid receipt email:', error);
            // Log email failure
            try {
              await pool.execute(`
                INSERT INTO order_emails (order_id, email_type, status, error_message)
                VALUES (?, 'paid_receipt', 'failed', ?)
              `, [orderId, error.message]);
            } catch (err) {
              console.error('Error logging email failure:', err);
            }
          });
      }
    }

    res.json({
      success: true,
      message: `Payment status updated to ${payment_status}`,
      paymentStatus: payment_status
    });

  } catch (error) {
    console.error('Error updating payment status:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update payment status',
      error: error.message
    });
  }
}

// Delete order (admin only)
export async function deleteOrder(req, res) {
  try {
    console.log(`🗑️ DELETE /api/orders/:id - Request received`);
    console.log(`   Method: ${req.method}`);
    console.log(`   Path: ${req.path}`);
    console.log(`   Params:`, req.params);
    console.log(`   User:`, req.user ? { id: req.user.id, email: req.user.email } : 'Not authenticated');
    
    const { id } = req.params;
    
    if (!id) {
      console.error('❌ No order ID provided in request params');
      return res.status(400).json({
        success: false,
        message: 'Order ID is required',
        params: req.params
      });
    }
    
    // Validate order ID
    const orderId = parseInt(id);
    if (isNaN(orderId) || orderId <= 0) {
      console.error(`❌ Invalid order ID: ${id} (parsed as: ${orderId})`);
      return res.status(400).json({
        success: false,
        message: 'Invalid order ID',
        providedId: id,
        parsedId: orderId
      });
    }
    
    console.log(`🔍 Checking if order ${orderId} exists in database...`);
    
    // Check if order exists
    const [existingOrder] = await pool.execute(
      'SELECT id, order_number, user_id, status FROM orders WHERE id = ?',
      [orderId]
    );

    if (existingOrder.length === 0) {
      console.error(`❌ Order ${orderId} not found in database`);
      return res.status(404).json({
        success: false,
        message: 'Order not found',
        orderId: orderId
      });
    }

    console.log(`✅ Order ${orderId} found: ${existingOrder[0].order_number}`);
    console.log(`🗑️ Proceeding to delete order ${orderId}...`);

    // Delete order (order_items will be deleted automatically due to CASCADE)
    const [result] = await pool.execute(
      'DELETE FROM orders WHERE id = ?',
      [orderId]
    );

    if (result.affectedRows === 0) {
      console.error(`❌ Delete operation affected 0 rows for order ${orderId}`);
      return res.status(404).json({
        success: false,
        message: 'Order not found or already deleted',
        orderId: orderId
      });
    }

    console.log(`✅ Order ${orderId} (${existingOrder[0].order_number}) deleted successfully. Affected rows: ${result.affectedRows}`);

    res.json({
      success: true,
      message: 'Order deleted successfully',
      deletedOrder: {
        id: existingOrder[0].id,
        order_number: existingOrder[0].order_number
      }
    });

  } catch (error) {
    console.error('❌ Error deleting order:', error);
    console.error('Error details:', {
      orderId: req.params.id,
      errorMessage: error.message,
      errorCode: error.code,
      errorStack: error.stack
    });
    
    res.status(500).json({
      success: false,
      message: 'Failed to delete order',
      error: error.message,
      orderId: req.params.id
    });
  }
}

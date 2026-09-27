import { pool } from '../db.js';
import {
  sendPaidReceiptEmail,
  sendPaymentStatusChangeEmail,
  sendOrderConfirmationEmail,
  sendAdminOrderNotificationEmail,
} from './emailService.js';
import { notifyOrderPaymentChange } from './notificationService.js';

function parseOrderItems(row) {
  if (!row?.items) return [];
  return row.items.split('||').map((item) => {
    const parts = item.split('|');
    const [
      itemId,
      name,
      description,
      image,
      quantity,
      unitPrice,
      totalPrice,
      material,
      size,
      washable,
      convertedCurrency,
      convertedUnitPrice,
      convertedTotalPrice,
    ] = parts;
    return {
      id: parseInt(itemId, 10) || null,
      name,
      product_name: name,
      product_description: description || '',
      description: description || '',
      product_image: image || '',
      image: image || '',
      quantity: parseInt(quantity, 10) || 1,
      price: parseFloat(unitPrice) || 0,
      unit_price: parseFloat(unitPrice) || 0,
      total: parseFloat(totalPrice) || 0,
      total_price: parseFloat(totalPrice) || 0,
      material: material || '',
      size: size || '',
      washable: washable === '1' || washable === 'true',
      converted_currency: convertedCurrency || null,
      converted_price: convertedUnitPrice ? parseFloat(convertedUnitPrice) : null,
      converted_unit_price: convertedUnitPrice ? parseFloat(convertedUnitPrice) : null,
      converted_total: convertedTotalPrice ? parseFloat(convertedTotalPrice) : null,
      converted_total_price: convertedTotalPrice ? parseFloat(convertedTotalPrice) : null,
    };
  });
}

async function loadOrderWithItems(orderId) {
  const [rows] = await pool.execute(
    `SELECT o.*,
      GROUP_CONCAT(
        CONCAT(oi.id, '|', oi.product_name, '|', COALESCE(oi.product_description, ''), '|',
          COALESCE(NULLIF(oi.product_image, ''), ''), '|',
          oi.quantity, '|', oi.unit_price, '|', oi.total_price, '|',
          COALESCE(oi.material, ''), '|', COALESCE(oi.size, ''), '|', oi.washable, '|',
          COALESCE(oi.converted_currency, ''), '|',
          COALESCE(oi.converted_unit_price, ''), '|',
          COALESCE(oi.converted_total_price, ''))
        SEPARATOR '||'
      ) AS items
     FROM orders o
     LEFT JOIN order_items oi ON o.id = oi.order_id
     WHERE o.id = ?
     GROUP BY o.id`,
    [orderId]
  );
  if (!rows.length) return null;
  const order = rows[0];
  return { order, items: parseOrderItems(order) };
}

async function logOrderEmail(orderId, emailType, status, errorMessage = null) {
  try {
    await pool.execute(
      `INSERT INTO order_emails (order_id, email_type, status, error_message)
       VALUES (?, ?, ?, ?)`,
      [orderId, emailType, status, errorMessage]
    );
  } catch (err) {
    console.error('order_emails log failed:', err.message);
  }
}

async function alreadySentPaidReceipt(orderId) {
  const [rows] = await pool.execute(
    `SELECT id FROM order_emails
     WHERE order_id = ? AND email_type = 'paid_receipt' AND status = 'sent'
     LIMIT 1`,
    [orderId]
  );
  return rows.length > 0;
}

async function alreadySentConfirmation(orderId) {
  const [rows] = await pool.execute(
    `SELECT id FROM order_emails
     WHERE order_id = ? AND email_type = 'confirmation' AND status = 'sent'
     LIMIT 1`,
    [orderId]
  );
  return rows.length > 0;
}

async function sendDeferredOrderEmails(order, items) {
  if (await alreadySentConfirmation(order.id)) return;

  const customerName = `${order.customer_first_name || ''} ${order.customer_last_name || ''}`.trim();
  const emailBase = {
    orderNumber: order.order_number,
    customerName: customerName || 'Customer',
    customerEmail: order.customer_email,
    customerPhone: order.customer_phone || null,
    total: parseFloat(order.total) || 0,
    subtotal: parseFloat(order.subtotal) || 0,
    shipping: parseFloat(order.shipping) || 0,
    items,
    shippingAddress: {
      address: order.shipping_address,
      city: order.shipping_city,
      state: order.shipping_state,
      country: order.shipping_country,
      postalCode: order.shipping_postal_code,
    },
    selectedCurrency: order.converted_currency || order.currency || 'RWF',
    paymentStatus: 'paid',
    paymentMethod: order.payment_method || 'card',
    status: order.status || 'pending',
  };

  const confirmation = await sendOrderConfirmationEmail(emailBase);
  if (confirmation.success) {
    await logOrderEmail(order.id, 'confirmation', 'sent');
  } else {
    await logOrderEmail(order.id, 'confirmation', 'failed', confirmation.error);
  }

  sendAdminOrderNotificationEmail({
    ...emailBase,
    paymentStatus: 'paid',
  }).catch((err) => console.error('Admin order notification error:', err.message));
}

/**
 * Send paid receipt + payment-status email after MoMo / TouchPay success.
 */
export async function notifyOrderPaid(orderId, { previousStatus = 'pending' } = {}) {
  try {
    if (await alreadySentPaidReceipt(orderId)) {
      return { success: true, skipped: true };
    }

    const loaded = await loadOrderWithItems(orderId);
    if (!loaded?.order) {
      return { success: false, error: 'Order not found' };
    }

    const { order, items } = loaded;
    if (!order.customer_email) {
      return { success: false, error: 'No customer email on order' };
    }

    const customerName = `${order.customer_first_name || ''} ${order.customer_last_name || ''}`.trim();
    const emailPayload = {
      orderNumber: order.order_number,
      customerName: customerName || 'Customer',
      customerEmail: order.customer_email,
      customerPhone: order.customer_phone || null,
      total: parseFloat(order.total) || 0,
      subtotal: parseFloat(order.subtotal) || 0,
      shipping: parseFloat(order.shipping) || 0,
      currency: order.currency || 'RWF',
      items,
      shippingAddress: {
        address: order.shipping_address,
        city: order.shipping_city,
        state: order.shipping_state,
        country: order.shipping_country,
        postalCode: order.shipping_postal_code,
      },
      paymentMethod: order.payment_method || 'mobile',
      selectedCurrency: order.converted_currency || order.currency || 'RWF',
    };

    if (previousStatus !== 'paid') {
      sendPaymentStatusChangeEmail(
        {
          orderNumber: order.order_number,
          customerName: emailPayload.customerName,
          customerEmail: order.customer_email,
          total: emailPayload.total,
          currency: emailPayload.currency,
          selectedCurrency: emailPayload.selectedCurrency,
          converted_total: order.converted_total || null,
        },
        previousStatus,
        'paid'
      ).catch((err) => console.error('Payment status email error:', err.message));

      if (order.user_id) {
        notifyOrderPaymentChange(order.user_id, order, previousStatus, 'paid').catch(() => {});
      }
    }

    await sendDeferredOrderEmails(order, items);

    const result = await sendPaidReceiptEmail(emailPayload);
    if (result.success) {
      await logOrderEmail(orderId, 'paid_receipt', 'sent');
      console.log(`✅ Paid receipt email sent for order ${order.order_number}`);
    } else {
      await logOrderEmail(orderId, 'paid_receipt', 'failed', result.error);
      console.error(`❌ Paid receipt email failed for order ${order.order_number}:`, result.error);
    }
    return result;
  } catch (error) {
    console.error('notifyOrderPaid error:', error);
    await logOrderEmail(orderId, 'paid_receipt', 'failed', error.message);
    return { success: false, error: error.message };
  }
}

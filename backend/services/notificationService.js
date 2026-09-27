import { pool } from '../db.js';

let tablesReady = false;

export async function ensureNotificationTables() {
  if (tablesReady) return;
  await pool.query(`
    CREATE TABLE IF NOT EXISTS user_push_tokens (
      id INT AUTO_INCREMENT PRIMARY KEY,
      user_id INT NOT NULL,
      expo_push_token VARCHAR(255) NOT NULL,
      platform VARCHAR(32) DEFAULT NULL,
      device_name VARCHAR(128) DEFAULT NULL,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      UNIQUE KEY uniq_user_token (user_id, expo_push_token),
      KEY idx_push_user (user_id)
    )
  `);
  await pool.query(`
    CREATE TABLE IF NOT EXISTS notifications (
      id INT AUTO_INCREMENT PRIMARY KEY,
      user_id INT NOT NULL,
      type VARCHAR(64) NOT NULL,
      title VARCHAR(255) NOT NULL,
      body TEXT NOT NULL,
      data JSON DEFAULT NULL,
      entity_type VARCHAR(64) DEFAULT NULL,
      entity_id VARCHAR(64) DEFAULT NULL,
      read_at TIMESTAMP NULL DEFAULT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      KEY idx_notif_user (user_id),
      KEY idx_notif_user_unread (user_id, read_at),
      KEY idx_notif_created (created_at)
    )
  `);
  tablesReady = true;
}

function prettyStatus(status) {
  return String(status || '')
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

async function sendExpoPush(tokens, { title, body, data }) {
  const list = [...new Set((tokens || []).filter(Boolean))];
  if (!list.length) return { sent: 0 };

  const messages = list.map((to) => ({
    to,
    sound: 'default',
    title,
    body,
    data: data || {},
    priority: 'high',
    channelId: 'guze-default',
  }));

  try {
    const res = await fetch('https://exp.host/--/api/v2/push/send', {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Accept-Encoding': 'gzip, deflate',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(messages),
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) {
      console.warn('Expo push failed:', res.status, json);
      return { sent: 0, error: json };
    }
    return { sent: messages.length, result: json };
  } catch (err) {
    console.warn('Expo push error:', err.message);
    return { sent: 0, error: err.message };
  }
}

/**
 * Create in-app notification + fan-out Expo push to user's devices.
 */
export async function notifyUser({
  userId,
  type,
  title,
  body,
  data = {},
  entityType = null,
  entityId = null,
}) {
  if (!userId) return null;
  try {
    await ensureNotificationTables();

    const payload = {
      ...(data || {}),
      type,
      entityType: entityType || data?.entityType || null,
      entityId: entityId != null ? String(entityId) : data?.entityId != null ? String(data.entityId) : null,
    };

    const [result] = await pool.query(
      `INSERT INTO notifications (user_id, type, title, body, data, entity_type, entity_id)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        userId,
        type,
        title,
        body,
        JSON.stringify(payload),
        entityType || payload.entityType,
        entityId != null ? String(entityId) : payload.entityId,
      ]
    );

    const notificationId = result.insertId;

    const [tokenRows] = await pool.query(
      'SELECT expo_push_token FROM user_push_tokens WHERE user_id = ?',
      [userId]
    );
    const tokens = tokenRows.map((r) => r.expo_push_token);

    await sendExpoPush(tokens, {
      title,
      body,
      data: { ...payload, notificationId },
    });

    return { id: notificationId };
  } catch (err) {
    console.error('notifyUser error:', err.message);
    return null;
  }
}

export async function registerPushToken(userId, { token, platform, deviceName }) {
  await ensureNotificationTables();
  if (!userId || !token) throw new Error('userId and token required');
  await pool.query(
    `INSERT INTO user_push_tokens (user_id, expo_push_token, platform, device_name)
     VALUES (?, ?, ?, ?)
     ON DUPLICATE KEY UPDATE
       platform = VALUES(platform),
       device_name = VALUES(device_name),
       updated_at = CURRENT_TIMESTAMP`,
    [userId, token, platform || null, deviceName || null]
  );
  return true;
}

export async function unregisterPushToken(userId, token) {
  await ensureNotificationTables();
  if (!userId || !token) return false;
  await pool.query(
    'DELETE FROM user_push_tokens WHERE user_id = ? AND expo_push_token = ?',
    [userId, token]
  );
  return true;
}

export async function listNotifications(userId, { limit = 50, offset = 0 } = {}) {
  await ensureNotificationTables();
  const lim = Math.min(Math.max(Number(limit) || 50, 1), 100);
  const off = Math.max(Number(offset) || 0, 0);
  const [rows] = await pool.query(
    `SELECT id, type, title, body, data, entity_type, entity_id, read_at, created_at
     FROM notifications
     WHERE user_id = ?
     ORDER BY created_at DESC
     LIMIT ? OFFSET ?`,
    [userId, lim, off]
  );
  const [countRows] = await pool.query(
    'SELECT COUNT(*) AS unread FROM notifications WHERE user_id = ? AND read_at IS NULL',
    [userId]
  );
  return {
    items: rows.map((r) => ({
      ...r,
      data: typeof r.data === 'string' ? JSON.parse(r.data || '{}') : r.data || {},
    })),
    unread: Number(countRows[0]?.unread || 0),
  };
}

export async function markNotificationRead(userId, id) {
  await ensureNotificationTables();
  await pool.query(
    'UPDATE notifications SET read_at = CURRENT_TIMESTAMP WHERE id = ? AND user_id = ? AND read_at IS NULL',
    [id, userId]
  );
  return true;
}

export async function markAllNotificationsRead(userId) {
  await ensureNotificationTables();
  await pool.query(
    'UPDATE notifications SET read_at = CURRENT_TIMESTAMP WHERE user_id = ? AND read_at IS NULL',
    [userId]
  );
  return true;
}

export async function getUnreadCount(userId) {
  await ensureNotificationTables();
  const [rows] = await pool.query(
    'SELECT COUNT(*) AS unread FROM notifications WHERE user_id = ? AND read_at IS NULL',
    [userId]
  );
  return Number(rows[0]?.unread || 0);
}

/** Domain helpers — call from controllers beside email */

export function notifyOrderStatusChange(userId, order, oldStatus, newStatus) {
  const orderNumber = order?.order_number || order?.id;
  return notifyUser({
    userId,
    type: 'order_status',
    title: 'Order update',
    body: `Order #${orderNumber} is now ${prettyStatus(newStatus)}.`,
    entityType: 'order',
    entityId: order?.id,
    data: {
      screen: 'OrderDetail',
      orderId: order?.id,
      orderNumber,
      oldStatus,
      newStatus,
    },
  });
}

export function notifyOrderPaymentChange(userId, order, oldPayment, newPayment) {
  const orderNumber = order?.order_number || order?.id;
  return notifyUser({
    userId,
    type: 'order_payment',
    title: newPayment === 'paid' ? 'Payment received' : 'Payment update',
    body:
      newPayment === 'paid'
        ? `Payment confirmed for order #${orderNumber}. Thank you!`
        : `Payment status for order #${orderNumber}: ${prettyStatus(newPayment)}.`,
    entityType: 'order',
    entityId: order?.id,
    data: {
      screen: 'OrderDetail',
      orderId: order?.id,
      orderNumber,
      oldPayment,
      newPayment,
    },
  });
}

export function notifyOrderPlaced(userId, order) {
  const orderNumber = order?.order_number || order?.id;
  return notifyUser({
    userId,
    type: 'order_placed',
    title: 'Order placed',
    body: `Your order #${orderNumber} was placed successfully.`,
    entityType: 'order',
    entityId: order?.id,
    data: { screen: 'OrderDetail', orderId: order?.id, orderNumber },
  });
}

export function notifyReturnStatusChange(userId, ret, newStatus) {
  return notifyUser({
    userId,
    type: 'return_status',
    title: 'Return update',
    body: `Your return request for order #${ret?.order_id} is now ${prettyStatus(newStatus)}.`,
    entityType: 'return',
    entityId: ret?.id,
    data: {
      screen: 'Returns',
      returnId: ret?.id,
      orderId: ret?.order_id,
      newStatus,
    },
  });
}

export function notifyReturnSubmitted(userId, ret) {
  return notifyUser({
    userId,
    type: 'return_submitted',
    title: 'Return requested',
    body: `We received your return request for order #${ret?.order_id}.`,
    entityType: 'return',
    entityId: ret?.id,
    data: { screen: 'Returns', returnId: ret?.id, orderId: ret?.order_id },
  });
}

export function notifyCustomOrderStatus(userId, order, oldStatus, newStatus) {
  return notifyUser({
    userId,
    type: 'custom_order_status',
    title: 'Custom order update',
    body: `Custom order #${order?.id} is now ${prettyStatus(newStatus)}.`,
    entityType: 'custom_order',
    entityId: order?.id,
    data: {
      screen: 'Profile',
      tab: 'custom',
      customOrderId: order?.id,
      oldStatus,
      newStatus,
    },
  });
}

export function notifyCustomOrderQuote(userId, order, amount) {
  const label = amount != null ? ` Quote: ${amount}.` : '';
  return notifyUser({
    userId,
    type: 'custom_order_quote',
    title: 'Custom order quote ready',
    body: `Your quote for custom order #${order?.id} is ready.${label} Open the app to pay.`,
    entityType: 'custom_order',
    entityId: order?.id,
    data: {
      screen: 'CustomOrderPay',
      customOrderId: order?.id,
      amount,
    },
  });
}

export function notifyBookingStatus(userId, booking, oldStatus, newStatus) {
  return notifyUser({
    userId,
    type: 'booking_status',
    title: 'Booking update',
    body: `Your ${booking?.service || 'booking'} is now ${prettyStatus(newStatus)}.`,
    entityType: 'booking',
    entityId: booking?.id,
    data: {
      screen: 'Book',
      bookingId: booking?.id,
      oldStatus,
      newStatus,
    },
  });
}

export async function resolveUserIdByEmail(email) {
  if (!email) return null;
  const [rows] = await pool.query(
    'SELECT id FROM users WHERE email = ? OR Email = ? LIMIT 1',
    [email, email]
  );
  return rows[0]?.id || null;
}

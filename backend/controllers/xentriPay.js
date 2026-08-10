import { pool } from '../db.js';
import {
  getXentriPayConfig,
  initiateCollection,
  getCollectionStatus,
  createPayout,
  getPayoutStatus,
  validateAccountName,
  getWalletBalance,
  checkXentriPayReachable,
  mapCollectionStatusToPayment,
  mapPayoutStatusToInternal,
  resolveTelecomProviderId,
  normalizeRwandaPhone,
  resolveCollectionPaymentMethod,
  getCardCheckoutUrls,
  extractCollectionPaymentUrl,
  extractCollectionGatewayStatus,
  resolveCollectionRefid,
  isCollectionPayloadPaid,
  resolveCollectionStatusForTransaction,
  resolveCollectionPhone,
  resolveCollectionAmountRwf,
  TELECOM_PROVIDER_IDS,
  BANK_PROVIDER_IDS,
} from '../services/xentriPayService.js';
import { notifyOrderPaid } from '../services/orderPaymentEmails.js';
import { applyCustomOrderPaymentSuccess, linkCustomOrdersToUserByEmail, getCustomOrderWithImages } from './customOrders.js';

function resolvePayPhone({ phone, fallbackPhone, method }) {
  return resolveCollectionPhone(phone || fallbackPhone, method);
}

function resolveUserId(req) {
  const user = req.user;
  if (!user) return null;
  const id = user.id ?? user.ID;
  if (id === undefined || id === null) return null;
  return id;
}

function isAdminUser(req) {
  const role = String(req.user?.role || req.user?.Role || '').toLowerCase();
  return role === 'admin';
}

function gatewayErrorMessage(error, fallback) {
  if (error?.gatewayStatus === 401 || error?.gatewayStatus === 403) {
    const base = getXentriPayConfig().apiBase;
    const envHint = base.includes('test.')
      ? 'This API key may be for production — set XENTRIPAY_API_BASE=https://xentripay.com'
      : 'This API key may be for sandbox — set XENTRIPAY_API_BASE=https://test.xentripay.com';
    return `XentriPay rejected the API key (${base}). ${envHint}. Also verify XENTRIPAY_API_KEY in backend .env and restart the server.`;
  }
  if (error?.status === 502 || error?.gatewayStatus === 502) {
    return 'XentriPay wallet service is unavailable. Add XENTRIPAY_API_KEY and XENTRIPAY_API_BASE=https://xentripay.com to the production backend .env, deploy the latest backend, and restart the server.';
  }
  return error?.message || fallback;
}

async function ensurePaymentTransactionsTable() {
  await pool.execute(`
    CREATE TABLE IF NOT EXISTS payment_transactions (
      id INT UNSIGNED NOT NULL AUTO_INCREMENT,
      order_id INT UNSIGNED NULL,
      custom_order_id INT UNSIGNED NULL,
      type ENUM('collection', 'payout') NOT NULL DEFAULT 'collection',
      provider VARCHAR(32) NOT NULL DEFAULT 'xentripay',
      customer_reference VARCHAR(128) NULL,
      gateway_refid VARCHAR(128) NULL,
      gateway_tid VARCHAR(128) NULL,
      internal_ref VARCHAR(128) NULL,
      amount INT NOT NULL,
      currency VARCHAR(8) NOT NULL DEFAULT 'RWF',
      payment_method VARCHAR(32) NULL,
      status VARCHAR(32) NOT NULL DEFAULT 'pending',
      gateway_status VARCHAR(64) NULL,
      gateway_response JSON NULL,
      msisdn VARCHAR(20) NULL,
      telecom_provider_id VARCHAR(16) NULL,
      recipient_name VARCHAR(255) NULL,
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      PRIMARY KEY (id),
      KEY idx_pt_order_id (order_id),
      KEY idx_pt_custom_order_id (custom_order_id),
      KEY idx_pt_gateway_refid (gateway_refid),
      KEY idx_pt_customer_reference (customer_reference),
      KEY idx_pt_status (status),
      KEY idx_pt_type (type)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `);

  try {
    const [cols] = await pool.query(
      `SELECT COLUMN_NAME FROM INFORMATION_SCHEMA.COLUMNS
       WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'payment_transactions'`
    );
    const existing = new Set(cols.map((c) => c.COLUMN_NAME));
    if (!existing.has('custom_order_id')) {
      await pool.execute(
        'ALTER TABLE payment_transactions ADD COLUMN custom_order_id INT UNSIGNED NULL AFTER order_id'
      );
      await pool.execute(
        'ALTER TABLE payment_transactions ADD KEY idx_pt_custom_order_id (custom_order_id)'
      );
    }
  } catch (e) {
    console.error('payment_transactions custom_order_id migration:', e.message);
  }
}

async function savePaymentTransaction(row) {
  await ensurePaymentTransactionsTable();
  const [result] = await pool.execute(
    `INSERT INTO payment_transactions (
      order_id, custom_order_id, type, provider, customer_reference, gateway_refid, gateway_tid, internal_ref,
      amount, currency, payment_method, status, gateway_status, gateway_response,
      msisdn, telecom_provider_id, recipient_name
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      row.order_id ?? null,
      row.custom_order_id ?? null,
      row.type || 'collection',
      row.provider || 'xentripay',
      row.customer_reference ?? null,
      row.gateway_refid ?? null,
      row.gateway_tid ?? null,
      row.internal_ref ?? null,
      row.amount,
      row.currency || 'RWF',
      row.payment_method ?? null,
      row.status || 'pending',
      row.gateway_status ?? null,
      row.gateway_response ? JSON.stringify(row.gateway_response) : null,
      row.msisdn ?? null,
      row.telecom_provider_id ?? null,
      row.recipient_name ?? null,
    ]
  );
  return result.insertId;
}

async function updatePaymentTransaction(id, fields) {
  const sets = [];
  const values = [];
  for (const [key, value] of Object.entries(fields)) {
    sets.push(`${key} = ?`);
    values.push(key === 'gateway_response' && value && typeof value === 'object' ? JSON.stringify(value) : value);
  }
  if (!sets.length) return;
  values.push(id);
  await pool.execute(`UPDATE payment_transactions SET ${sets.join(', ')}, updated_at = NOW() WHERE id = ?`, values);
}

const PENDING_TX_STATUSES = ['pending', 'processing', 'initiated', 'awaiting_payment'];

async function syncCollectionTransaction(tx) {
  const refid = tx.gateway_refid || tx.customer_reference;
  if (!refid) return tx.status;

  const statusResult = await resolveCollectionStatusForTransaction(tx, tx.customer_reference || refid);

  if (tx.custom_order_id) {
    return syncCustomOrderFromCollectionStatus(
      tx.custom_order_id,
      statusResult.gatewayStatus,
      statusResult.payload,
      tx.id
    );
  }
  if (tx.order_id) {
    return syncOrderFromCollectionStatus(
      tx.order_id,
      statusResult.gatewayStatus,
      statusResult.payload,
      tx.id
    );
  }

  const paymentStatus = isCollectionPayloadPaid(statusResult.payload)
    ? 'paid'
    : mapCollectionStatusToPayment(statusResult.gatewayStatus, statusResult.payload);

  await updatePaymentTransaction(tx.id, {
    status: paymentStatus,
    gateway_status: statusResult.gatewayStatus ?? extractCollectionGatewayStatus(statusResult.payload),
    gateway_response: statusResult.payload,
  });

  return paymentStatus;
}

async function syncPayoutTransaction(tx) {
  const customerRef = tx.customer_reference;
  if (!customerRef) return tx.status;

  try {
    const gatewayData = await getPayoutStatus(customerRef);
    const gatewayStatus =
      gatewayData?.data?.status ||
      gatewayData?.status ||
      gatewayData?.payout?.status ||
      extractCollectionGatewayStatus(gatewayData);
    const internalStatus = mapPayoutStatusToInternal(gatewayStatus);

    await updatePaymentTransaction(tx.id, {
      status: internalStatus,
      gateway_status: gatewayStatus,
      gateway_response: gatewayData,
    });

    return internalStatus;
  } catch (error) {
    console.error('Payout sync error:', customerRef, error.message);
    return tx.status;
  }
}

/** Sync one gateway transaction row with XentriPay and linked orders. */
async function syncPaymentTransactionRecord(tx) {
  if (tx.type === 'payout') return syncPayoutTransaction(tx);
  return syncCollectionTransaction(tx);
}

async function syncPendingPaymentTransactions({ limit = 40 } = {}) {
  await ensurePaymentTransactionsTable();
  const placeholders = PENDING_TX_STATUSES.map(() => '?').join(', ');
  const [rows] = await pool.query(
    `SELECT * FROM payment_transactions
     WHERE status IN (${placeholders})
     ORDER BY updated_at ASC
     LIMIT ?`,
    [...PENDING_TX_STATUSES, limit]
  );

  let updated = 0;
  let paid = 0;
  let failed = 0;

  for (const tx of rows) {
    const before = String(tx.status || '').toLowerCase();
    try {
      const after = String(await syncPaymentTransactionRecord(tx) || '').toLowerCase();
      if (after !== before) updated += 1;
      if (after === 'paid' || after === 'completed') paid += 1;
      if (after === 'failed') failed += 1;
    } catch (error) {
      console.error('syncPaymentTransactionRecord error:', tx.id, error.message);
    }
  }

  return { scanned: rows.length, updated, paid, failed };
}

async function markOrderPaid(orderId, previousStatus) {
  await pool.execute('UPDATE orders SET payment_status = ?, updated_at = NOW() WHERE id = ?', [
    'paid',
    orderId,
  ]);
  notifyOrderPaid(orderId, { previousStatus }).catch((err) =>
    console.error('Paid notification email error:', err.message)
  );
}

async function syncOrderFromCollectionStatus(orderId, gatewayStatus, gatewayPayload = null, txId = null) {
  const paymentStatus = isCollectionPayloadPaid(gatewayPayload)
    ? 'paid'
    : mapCollectionStatusToPayment(gatewayStatus, gatewayPayload);
  const [rows] = await pool.execute('SELECT id, payment_status FROM orders WHERE id = ? LIMIT 1', [orderId]);
  if (!rows.length) return paymentStatus;

  const order = rows[0];

  if (paymentStatus === 'paid' && order.payment_status !== 'paid') {
    await markOrderPaid(order.id, order.payment_status || 'pending');
  } else if (
    paymentStatus === 'failed' &&
    order.payment_status !== 'paid' &&
    (order.payment_status === 'pending' || order.payment_status === 'awaiting_payment')
  ) {
    await pool.execute('UPDATE orders SET payment_status = ?, updated_at = NOW() WHERE id = ?', [
      'failed',
      order.id,
    ]);
  }

  const [fresh] = await pool.execute('SELECT payment_status FROM orders WHERE id = ?', [orderId]);
  const effectiveStatus = fresh[0]?.payment_status === 'paid' ? 'paid' : paymentStatus;

  if (txId) {
    await updatePaymentTransaction(txId, {
      status: effectiveStatus,
      gateway_status: gatewayStatus ?? extractCollectionGatewayStatus(gatewayPayload),
      gateway_response: gatewayPayload,
    });
  }

  return effectiveStatus;
}

async function syncCustomOrderFromCollectionStatus(
  customOrderId,
  gatewayStatus,
  gatewayPayload = null,
  txId = null
) {
  const paymentStatus = isCollectionPayloadPaid(gatewayPayload)
    ? 'paid'
    : mapCollectionStatusToPayment(gatewayStatus, gatewayPayload);
  const [rows] = await pool.execute(
    'SELECT id, payment_status FROM custom_orders WHERE id = ? LIMIT 1',
    [customOrderId]
  );
  if (!rows.length) return paymentStatus;

  const order = rows[0];

  if (paymentStatus === 'paid' && order.payment_status !== 'paid') {
    await applyCustomOrderPaymentSuccess(customOrderId);
  } else if (
    paymentStatus === 'failed' &&
    order.payment_status !== 'paid' &&
    (order.payment_status === 'awaiting_payment' || order.payment_status === 'none')
  ) {
    await pool.execute('UPDATE custom_orders SET payment_status = ?, updated_at = NOW() WHERE id = ?', [
      'failed',
      customOrderId,
    ]);
  }

  const [fresh] = await pool.execute('SELECT payment_status FROM custom_orders WHERE id = ?', [customOrderId]);
  const effectiveStatus = fresh[0]?.payment_status === 'paid' ? 'paid' : paymentStatus;

  if (txId) {
    await updatePaymentTransaction(txId, {
      status: effectiveStatus,
      gateway_status: gatewayStatus ?? extractCollectionGatewayStatus(gatewayPayload),
      gateway_response: gatewayPayload,
    });
  }

  return effectiveStatus;
}

async function reconcileCustomOrderPayment(customOrderId) {
  await ensurePaymentTransactionsTable();
  const [txRows] = await pool.execute(
    `SELECT * FROM payment_transactions
     WHERE custom_order_id = ? AND type = 'collection'
     ORDER BY created_at DESC LIMIT 1`,
    [customOrderId]
  );
  if (!txRows.length) {
    const [orders] = await pool.execute('SELECT payment_status, status FROM custom_orders WHERE id = ?', [
      customOrderId,
    ]);
    return {
      paymentStatus: orders[0]?.payment_status || 'none',
      orderStatus: orders[0]?.status || null,
      customOrder: await getCustomOrderWithImages(customOrderId),
    };
  }

  const tx = txRows[0];
  const customerReference = tx.customer_reference || `CO-${customOrderId}`;
  const statusResult = await resolveCollectionStatusForTransaction(tx, customerReference);
  const paymentStatus = await syncCustomOrderFromCollectionStatus(
    customOrderId,
    statusResult.gatewayStatus,
    statusResult.payload,
    tx.id
  );

  const [updated] = await pool.execute('SELECT payment_status, status FROM custom_orders WHERE id = ?', [
    customOrderId,
  ]);
  const fullOrder = await getCustomOrderWithImages(customOrderId);

  return {
    paymentStatus: updated[0]?.payment_status || paymentStatus,
    orderStatus: updated[0]?.status || null,
    gatewayStatus: statusResult.gatewayStatus,
    refid: statusResult.refid,
    customOrder: fullOrder,
  };
}

async function reconcileOrderPayment(orderId) {
  await ensurePaymentTransactionsTable();
  const [txRows] = await pool.execute(
    `SELECT * FROM payment_transactions
     WHERE order_id = ? AND type = 'collection'
     ORDER BY created_at DESC LIMIT 1`,
    [orderId]
  );
  if (!txRows.length) {
    const [orders] = await pool.execute('SELECT payment_status FROM orders WHERE id = ?', [orderId]);
    return {
      paymentStatus: orders[0]?.payment_status || 'pending',
      order: { id: Number(orderId) },
    };
  }

  const tx = txRows[0];
  const statusResult = await resolveCollectionStatusForTransaction(tx, tx.customer_reference);
  const paymentStatus = await syncOrderFromCollectionStatus(
    orderId,
    statusResult.gatewayStatus,
    statusResult.payload,
    tx.id
  );

  const [updated] = await pool.execute('SELECT payment_status FROM orders WHERE id = ?', [orderId]);
  return {
    paymentStatus: updated[0]?.payment_status || paymentStatus,
    gatewayStatus: statusResult.gatewayStatus,
    refid: statusResult.refid,
    order: { id: Number(orderId) },
  };
}

/** Unified payment gateway status (XentriPay). */
export async function getUnifiedPaymentStatus(req, res) {
  const xentri = getXentriPayConfig();
  const xentriReachable = xentri.isConfigured ? await checkXentriPayReachable() : { reachable: false };

  res.json({
    success: true,
    provider: xentri.isConfigured ? 'xentripay' : null,
    xentripayConfigured: xentri.isConfigured,
    xentripayReachable: xentriReachable.reachable,
    xentripayError: xentriReachable.reachable ? undefined : xentriReachable.error,
    gatewayReachable: xentriReachable.reachable,
    telecomProviders: TELECOM_PROVIDER_IDS,
    bankProviders: BANK_PROVIDER_IDS,
  });
}

/** Initiate XentriPay collection for an order (mobile or card). */
export async function collectPayment(req, res) {
  try {
    const config = getXentriPayConfig();
    if (!config.isConfigured) {
      return res.status(503).json({
        success: false,
        message: 'XentriPay is not configured. Set XENTRIPAY_API_KEY in backend .env',
      });
    }

    const userId = resolveUserId(req);
    if (!userId) {
      return res.status(401).json({ success: false, message: 'Authentication required' });
    }

    const { orderId, phone, method = 'mobile', provider = 'mtn' } = req.body;
    if (!orderId) {
      return res.status(400).json({ success: false, message: 'orderId is required' });
    }

    const [rows] = await pool.execute(
      `SELECT id, order_number, total, payment_status,
        customer_first_name, customer_last_name, customer_email, customer_phone
      FROM orders WHERE id = ? AND user_id = ?`,
      [orderId, userId]
    );

    if (!rows.length) {
      return res.status(404).json({ success: false, message: 'Order not found' });
    }

    const order = rows[0];
    if (order.payment_status === 'paid') {
      return res.status(400).json({ success: false, message: 'Order is already paid' });
    }

    const payPhone = resolvePayPhone({
      phone,
      fallbackPhone: order.customer_phone,
      method,
    });

    const pmethod = resolveCollectionPaymentMethod(method);
    const customerName = `${order.customer_first_name || ''} ${order.customer_last_name || ''}`.trim();
    const cardUrls =
      pmethod === 'cc'
        ? getCardCheckoutUrls({ orderId: order.id, orderNumber: order.order_number })
        : {};

    const gatewayResponse = await initiateCollection({
      email: order.customer_email,
      cname: customerName || config.businessName,
      amount: resolveCollectionAmountRwf(order.total),
      phone: payPhone,
      pmethod,
      customerReference: order.order_number,
      details: `Guze order ${order.order_number}`,
      redirectUrl: cardUrls.redirectUrl,
      returnUrl: cardUrls.returnUrl,
    });

    const refid = resolveCollectionRefid(gatewayResponse, order.order_number);
    const paymentUrl = extractCollectionPaymentUrl(gatewayResponse);

    if (pmethod === 'cc' && !paymentUrl) {
      return res.status(502).json({
        success: false,
        message: 'XentriPay did not return a card checkout URL. Try again or use mobile money.',
        refid,
        gateway: gatewayResponse,
      });
    }

    await savePaymentTransaction({
      order_id: order.id,
      type: 'collection',
      customer_reference: order.order_number,
      gateway_refid: refid,
      gateway_tid: gatewayResponse.tid || null,
      internal_ref: gatewayResponse.authkey || null,
      amount: Math.round(Number(order.total)),
      payment_method: method === 'card' ? 'card' : provider,
      status: 'pending',
      gateway_status: gatewayResponse.success ? 'INITIATED' : 'PENDING',
      gateway_response: gatewayResponse,
      msisdn: normalizeRwandaPhone(payPhone),
      telecom_provider_id: method === 'mobile' ? resolveTelecomProviderId(provider) : null,
    });

    const reply =
      gatewayResponse.reply ||
      (pmethod === 'cc'
        ? paymentUrl
          ? 'Redirect to XentriPay secure checkout to complete your card payment.'
          : 'Card payment initiated. Complete payment on the XentriPay checkout page.'
        : 'Check your phone to approve the mobile money payment.');

    res.json({
      success: true,
      message: reply,
      paymentStatus: 'pending',
      refid,
      paymentUrl: paymentUrl || null,
      paymentMethod: pmethod === 'cc' ? 'card' : 'mobile',
      redirectUrl: cardUrls.redirectUrl || null,
      gateway: gatewayResponse,
      order: { id: order.id, orderNumber: order.order_number },
    });
  } catch (error) {
    console.error('XentriPay collect error:', error.message, error.data || '');
    const status = error.status && error.status >= 400 && error.status < 600 ? error.status : 500;
    res.status(status).json({
      success: false,
      message: error.message || 'Failed to initiate payment',
      ...(process.env.NODE_ENV !== 'production' && error.data ? { details: error.data } : {}),
    });
  }
}

/** Poll collection status for an order (customer). */
export async function pollCollectionStatus(req, res) {
  try {
    const userId = resolveUserId(req);
    const { orderId } = req.params;

    const [orders] = await pool.execute(
      'SELECT id, order_number, payment_status, total FROM orders WHERE id = ? AND user_id = ?',
      [orderId, userId]
    );
    if (!orders.length) {
      return res.status(404).json({ success: false, message: 'Order not found' });
    }

    await ensurePaymentTransactionsTable();

    const order = orders[0];
    const result = await reconcileOrderPayment(orderId);

    res.json({
      success: true,
      paymentStatus: result.paymentStatus,
      gatewayStatus: result.gatewayStatus,
      refid: result.refid,
      order: { id: order.id, orderNumber: order.order_number },
    });
  } catch (error) {
    console.error('XentriPay poll status error:', error.message);
    res.status(500).json({ success: false, message: error.message || 'Failed to check payment status' });
  }
}

/** Initiate XentriPay collection for a custom order quote. */
export async function collectCustomOrderPayment(req, res) {
  try {
    const config = getXentriPayConfig();
    if (!config.isConfigured) {
      return res.status(503).json({
        success: false,
        message: 'XentriPay is not configured. Set XENTRIPAY_API_KEY in backend .env',
      });
    }

    const userId = resolveUserId(req);
    const userEmail = req.user?.email;
    if (!userId) {
      return res.status(401).json({ success: false, message: 'Authentication required' });
    }

    const { customOrderId, phone, method = 'mobile', provider = 'mtn' } = req.body;
    if (!customOrderId) {
      return res.status(400).json({ success: false, message: 'customOrderId is required' });
    }

    await linkCustomOrdersToUserByEmail(userId, userEmail);

    const [rows] = await pool.execute(
      `SELECT id, names, email, phone, quoted_price, currency, payment_status, status, user_id
       FROM custom_orders
       WHERE id = ?
         AND (user_id = ? OR LOWER(TRIM(email)) = LOWER(TRIM(?)))`,
      [customOrderId, userId, userEmail || '']
    );

    if (!rows.length) {
      return res.status(404).json({ success: false, message: 'Custom order not found' });
    }

    const order = rows[0];
    if (order.payment_status === 'paid') {
      return res.status(400).json({ success: false, message: 'This custom order is already paid' });
    }
    const amount = Math.round(Number(order.quoted_price));
    if (!Number.isFinite(amount) || amount <= 0) {
      return res.status(400).json({
        success: false,
        message: 'No payment is due on this order yet. Wait for our team to send your quote.',
      });
    }
    if (order.status !== 'awaiting_payment' && order.payment_status !== 'awaiting_payment') {
      return res.status(400).json({
        success: false,
        message: 'No payment is due on this order yet. Wait for our team to send your quote.',
      });
    }

    const payPhone = resolvePayPhone({
      phone,
      fallbackPhone: order.phone,
      method,
    });

    const customerReference = `CO-${order.id}`;
    const pmethod = resolveCollectionPaymentMethod(method);
    const cardUrls =
      pmethod === 'cc'
        ? getCardCheckoutUrls({ customOrderId: order.id, orderNumber: customerReference })
        : {};

    const gatewayResponse = await initiateCollection({
      email: order.email,
      cname: order.names || config.businessName,
      amount: resolveCollectionAmountRwf(amount),
      phone: payPhone,
      pmethod,
      customerReference,
      details: `Guze custom order ${customerReference}`,
      redirectUrl: cardUrls.redirectUrl,
      returnUrl: cardUrls.returnUrl,
    });

    const refid = resolveCollectionRefid(gatewayResponse, customerReference) || customerReference;
    const paymentUrl = extractCollectionPaymentUrl(gatewayResponse);

    if (pmethod === 'cc' && !paymentUrl) {
      return res.status(502).json({
        success: false,
        message: 'XentriPay did not return a card checkout URL. Try again or use mobile money.',
        refid,
        gateway: gatewayResponse,
      });
    }

    await savePaymentTransaction({
      order_id: null,
      custom_order_id: order.id,
      type: 'collection',
      customer_reference: customerReference,
      gateway_refid: refid,
      gateway_tid: gatewayResponse.tid || null,
      internal_ref: gatewayResponse.authkey || null,
      amount,
      currency: order.currency || 'RWF',
      payment_method: method === 'card' ? 'card' : provider,
      status: 'pending',
      gateway_status: extractCollectionGatewayStatus(gatewayResponse) || (gatewayResponse.success ? 'INITIATED' : 'PENDING'),
      gateway_response: gatewayResponse,
      msisdn: normalizeRwandaPhone(payPhone),
      telecom_provider_id: method === 'mobile' ? resolveTelecomProviderId(provider) : null,
    });

    const reply =
      gatewayResponse.reply ||
      (pmethod === 'cc'
        ? paymentUrl
          ? 'Redirect to XentriPay secure checkout to complete your card payment.'
          : 'Card payment initiated. Complete payment on the XentriPay checkout page.'
        : 'Check your phone to approve the mobile money payment.');

    res.json({
      success: true,
      message: reply,
      paymentStatus: 'awaiting_payment',
      orderStatus: order.status,
      refid,
      paymentUrl: paymentUrl || null,
      paymentMethod: pmethod === 'cc' ? 'card' : 'mobile',
      redirectUrl: cardUrls.redirectUrl || null,
      customOrder: {
        id: order.id,
        reference: customerReference,
        amount,
        currency: order.currency || 'RWF',
        payment_status: order.payment_status,
        status: order.status,
      },
    });
  } catch (error) {
    console.error('XentriPay custom order collect error:', error.message, error.data || '');
    const status = error.status && error.status >= 400 && error.status < 600 ? error.status : 500;
    res.status(status).json({
      success: false,
      message: error.message || 'Failed to initiate payment',
    });
  }
}

/** Poll collection status for a custom order (customer). */
export async function pollCustomOrderCollectionStatus(req, res) {
  try {
    const userId = resolveUserId(req);
    const userEmail = req.user?.email;
    const { customOrderId } = req.params;

    await linkCustomOrdersToUserByEmail(userId, userEmail);

    const [orders] = await pool.execute(
      `SELECT id, payment_status, quoted_price, currency, status
       FROM custom_orders
       WHERE id = ?
         AND (user_id = ? OR LOWER(TRIM(email)) = LOWER(TRIM(?)))`,
      [customOrderId, userId, userEmail || '']
    );
    if (!orders.length) {
      return res.status(404).json({ success: false, message: 'Custom order not found' });
    }

    const result = await reconcileCustomOrderPayment(customOrderId);

    res.json({
      success: true,
      paymentStatus: result.paymentStatus,
      orderStatus: result.orderStatus,
      gatewayStatus: result.gatewayStatus,
      refid: result.refid,
      customOrder: result.customOrder,
    });
  } catch (error) {
    console.error('XentriPay custom order poll error:', error.message);
    res.status(500).json({ success: false, message: error.message || 'Failed to check payment status' });
  }
}

/** Force-sync custom order payment with XentriPay (customer or admin). */
export async function syncCustomOrderPayment(req, res) {
  try {
    const userId = resolveUserId(req);
    const userEmail = req.user?.email;
    const { customOrderId } = req.params;
    const admin = isAdminUser(req);

    if (!admin) {
      await linkCustomOrdersToUserByEmail(userId, userEmail);
      const [orders] = await pool.execute(
        `SELECT id FROM custom_orders
         WHERE id = ?
           AND (user_id = ? OR LOWER(TRIM(email)) = LOWER(TRIM(?)))`,
        [customOrderId, userId, userEmail || '']
      );
      if (!orders.length) {
        return res.status(404).json({ success: false, message: 'Custom order not found' });
      }
    } else {
      const [orders] = await pool.execute('SELECT id FROM custom_orders WHERE id = ?', [customOrderId]);
      if (!orders.length) {
        return res.status(404).json({ success: false, message: 'Custom order not found' });
      }
    }

    const result = await reconcileCustomOrderPayment(customOrderId);
    res.json({ success: true, ...result });
  } catch (error) {
    console.error('XentriPay custom order sync error:', error.message);
    res.status(500).json({ success: false, message: error.message || 'Failed to sync payment' });
  }
}

/** Force-sync regular order payment with XentriPay (customer). */
export async function syncOrderPayment(req, res) {
  try {
    const userId = resolveUserId(req);
    const { orderId } = req.params;

    const [orders] = await pool.execute(
      'SELECT id, order_number, payment_status FROM orders WHERE id = ? AND user_id = ?',
      [orderId, userId]
    );
    if (!orders.length) {
      return res.status(404).json({ success: false, message: 'Order not found' });
    }

    await ensurePaymentTransactionsTable();
    const result = await reconcileOrderPayment(orderId);
    const order = orders[0];

    res.json({
      success: true,
      paymentStatus: result.paymentStatus,
      gatewayStatus: result.gatewayStatus,
      refid: result.refid,
      order: { id: order.id, orderNumber: order.order_number },
    });
  } catch (error) {
    console.error('XentriPay order sync error:', error.message);
    res.status(500).json({ success: false, message: error.message || 'Failed to sync payment' });
  }
}

/** Admin: wallet balance. */
export async function adminGetWallet(req, res) {
  if (!isAdminUser(req)) {
    return res.status(403).json({ success: false, message: 'Admin access required' });
  }
  const config = getXentriPayConfig();
  if (!config.isConfigured) {
    return res.status(503).json({
      success: false,
      message: 'XentriPay is not configured on this server.',
      hint: 'Set XENTRIPAY_API_KEY, XENTRIPAY_API_BASE=https://xentripay.com, and restart the backend.',
    });
  }
  try {
    const wallet = await getWalletBalance();
    res.json({ success: true, wallet });
  } catch (error) {
    const status = error.status || 503;
    res.status(status).json({
      success: false,
      message: gatewayErrorMessage(error, 'Failed to load wallet'),
      hint:
        status === 502 || status === 503
          ? 'Deploy backend with XentriPay env vars (see backend/.env.example) and restart the server.'
          : undefined,
    });
  }
}

/** Admin: list payment transactions (optionally sync pending with XentriPay first). */
export async function adminListTransactions(req, res) {
  if (!isAdminUser(req)) {
    return res.status(403).json({ success: false, message: 'Admin access required' });
  }
  try {
    const syncPending =
      req.query.syncPending === '1' ||
      req.query.syncPending === 'true' ||
      req.query.sync === '1' ||
      req.query.sync === 'true';

    let syncSummary = null;
    if (syncPending) {
      syncSummary = await syncPendingPaymentTransactions({ limit: 40 });
    }

    await ensurePaymentTransactionsTable();
    const type = (req.query.type || '').trim();
    const status = (req.query.status || '').trim();
    const page = Math.max(1, parseInt(String(req.query.page || '1'), 10) || 1);
    const pageSize = Math.min(100, Math.max(1, parseInt(String(req.query.pageSize || '20'), 10) || 20));
    const offset = (page - 1) * pageSize;

    let where = 'WHERE 1=1';
    const params = [];
    if (type) {
      where += ' AND pt.type = ?';
      params.push(type);
    }
    if (status) {
      where += ' AND pt.status = ?';
      params.push(status);
    }

    const [countRows] = await pool.query(
      `SELECT COUNT(*) AS cnt FROM payment_transactions pt ${where}`,
      params
    );
    const total = countRows[0]?.cnt || 0;

    const [items] = await pool.query(
      `SELECT pt.*,
              o.order_number,
              COALESCE(o.customer_email, co.email) AS customer_email,
              COALESCE(o.customer_first_name, co.names) AS customer_first_name,
              COALESCE(o.customer_last_name, '') AS customer_last_name,
              co.id AS custom_order_ref,
              CASE
                WHEN pt.custom_order_id IS NOT NULL THEN 'custom'
                WHEN pt.order_id IS NOT NULL THEN 'store'
                ELSE 'other'
              END AS order_source,
              CASE
                WHEN pt.custom_order_id IS NOT NULL THEN CONCAT('CO-', pt.custom_order_id)
                ELSE o.order_number
              END AS display_reference
       FROM payment_transactions pt
       LEFT JOIN orders o ON pt.order_id = o.id
       LEFT JOIN custom_orders co ON pt.custom_order_id = co.id
       ${where}
       ORDER BY pt.created_at DESC
       LIMIT ? OFFSET ?`,
      [...params, pageSize, offset]
    );

    res.json({ success: true, page, pageSize, total, items, syncSummary });
  } catch (error) {
    console.error('adminListTransactions error:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch payment transactions' });
  }
}

/** Admin: sync all pending gateway transactions with XentriPay. */
export async function adminSyncPendingTransactions(req, res) {
  if (!isAdminUser(req)) {
    return res.status(403).json({ success: false, message: 'Admin access required' });
  }
  try {
    const limit = Math.min(80, Math.max(1, parseInt(String(req.query.limit || '40'), 10) || 40));
    const summary = await syncPendingPaymentTransactions({ limit });
    res.json({ success: true, ...summary });
  } catch (error) {
    console.error('adminSyncPendingTransactions error:', error);
    res.status(500).json({ success: false, message: error.message || 'Failed to sync transactions' });
  }
}

/** Admin: refresh collection status by refid. */
export async function adminRefreshCollectionStatus(req, res) {
  if (!isAdminUser(req)) {
    return res.status(403).json({ success: false, message: 'Admin access required' });
  }
  try {
    const { refid } = req.params;
    await ensurePaymentTransactionsTable();

    let [txRows] = await pool.execute(
      'SELECT * FROM payment_transactions WHERE gateway_refid = ? LIMIT 1',
      [refid]
    );
    if (!txRows.length) {
      [txRows] = await pool.execute(
        'SELECT * FROM payment_transactions WHERE customer_reference = ? ORDER BY created_at DESC LIMIT 1',
        [refid]
      );
    }

    if (txRows.length) {
      const tx = txRows[0];
      const paymentStatus = await syncPaymentTransactionRecord(tx);
      const [fresh] = await pool.execute(
        'SELECT gateway_status, gateway_response FROM payment_transactions WHERE id = ?',
        [tx.id]
      );
      let payload = null;
      try {
        payload = fresh[0]?.gateway_response
          ? typeof fresh[0].gateway_response === 'string'
            ? JSON.parse(fresh[0].gateway_response)
            : fresh[0].gateway_response
          : null;
      } catch {
        payload = null;
      }

      return res.json({
        success: true,
        refid,
        gatewayStatus: fresh[0]?.gateway_status,
        paymentStatus,
        data: payload,
      });
    }

    const statusData = await getCollectionStatus(refid).catch(() => ({}));
    const gatewayStatus = extractCollectionGatewayStatus(statusData);
    res.json({ success: true, refid, gatewayStatus, data: statusData, note: 'transaction not linked in database' });
  } catch (error) {
    res.status(error.status || 500).json({ success: false, message: error.message });
  }
}

/** Admin: create payout. */
export async function adminCreatePayout(req, res) {
  if (!isAdminUser(req)) {
    return res.status(403).json({ success: false, message: 'Admin access required' });
  }
  try {
    const { customerReference, telecomProviderId, msisdn, name, amount } = req.body;
    if (!customerReference || !telecomProviderId || !msisdn || !name || !amount) {
      return res.status(400).json({
        success: false,
        message: 'customerReference, telecomProviderId, msisdn, name, and amount are required',
      });
    }

    const gatewayResponse = await createPayout({
      customerReference,
      telecomProviderId,
      msisdn,
      name,
      amount,
    });

    await savePaymentTransaction({
      order_id: null,
      type: 'payout',
      customer_reference: customerReference,
      gateway_refid: gatewayResponse.internalRef || null,
      internal_ref: gatewayResponse.id ? String(gatewayResponse.id) : null,
      amount: Math.round(Number(amount)),
      payment_method: 'payout',
      status: mapPayoutStatusToInternal(gatewayResponse.status),
      gateway_status: gatewayResponse.status,
      gateway_response: gatewayResponse,
      msisdn: normalizeRwandaPhone(msisdn),
      telecom_provider_id: String(telecomProviderId),
      recipient_name: name,
    });

    res.json({ success: true, payout: gatewayResponse });
  } catch (error) {
    res.status(error.status || 500).json({ success: false, message: error.message, details: error.data });
  }
}

/** Admin: check payout status. */
export async function adminCheckPayoutStatus(req, res) {
  if (!isAdminUser(req)) {
    return res.status(403).json({ success: false, message: 'Admin access required' });
  }
  try {
    const { customerRef } = req.query;
    if (!customerRef) {
      return res.status(400).json({ success: false, message: 'customerRef is required' });
    }
    const data = await getPayoutStatus(customerRef);
    res.json({ success: true, data });
  } catch (error) {
    res.status(error.status || 500).json({ success: false, message: error.message });
  }
}

/** Admin: validate account name before payout. */
export async function adminValidateAccount(req, res) {
  if (!isAdminUser(req)) {
    return res.status(403).json({ success: false, message: 'Admin access required' });
  }
  try {
    const { accountNumber, bankId } = req.body;
    if (!accountNumber || !bankId) {
      return res.status(400).json({ success: false, message: 'accountNumber and bankId are required' });
    }
    const data = await validateAccountName({ accountNumber, bankId });
    res.json({ success: true, data });
  } catch (error) {
    res.status(error.status || 500).json({ success: false, message: error.message });
  }
}

/** XentriPay server-to-server callback after card checkout (returl). */
export async function xentriPayCallback(req, res) {
  try {
    const payload = { ...(req.query || {}), ...(req.body || {}) };
    const refCandidates = [
      payload.refid,
      payload.refId,
      payload.reference,
      payload.rid,
      payload.authkey,
      payload.tid,
    ]
      .map((v) => (v === undefined || v === null ? '' : String(v).trim()))
      .filter(Boolean);

    if (!refCandidates.length) {
      return res.status(200).json({ received: true });
    }

    await ensurePaymentTransactionsTable();

    let tx = null;
    for (const refid of refCandidates) {
      const [byGateway] = await pool.execute(
        'SELECT * FROM payment_transactions WHERE gateway_refid = ? ORDER BY created_at DESC LIMIT 1',
        [refid]
      );
      if (byGateway.length) {
        tx = byGateway[0];
        break;
      }

      const [byCustomer] = await pool.execute(
        'SELECT * FROM payment_transactions WHERE customer_reference = ? ORDER BY created_at DESC LIMIT 1',
        [refid]
      );
      if (byCustomer.length) {
        tx = byCustomer[0];
        break;
      }

      const [byInternal] = await pool.execute(
        'SELECT * FROM payment_transactions WHERE internal_ref = ? OR gateway_tid = ? ORDER BY created_at DESC LIMIT 1',
        [refid, refid]
      );
      if (byInternal.length) {
        tx = byInternal[0];
        break;
      }
    }

    if (!tx) {
      return res.status(200).json({ received: true, note: 'transaction not found' });
    }

    const lookupRef = refCandidates[0] || tx.gateway_refid || tx.customer_reference;
    const statusResult = await resolveCollectionStatusForTransaction(tx, lookupRef);
    const gatewayStatus = statusResult.gatewayStatus;
    const gatewayPayload = statusResult.payload;
    const refid = statusResult.refid || tx.gateway_refid || lookupRef;

    let paymentStatus;
    if (tx.custom_order_id) {
      paymentStatus = await syncCustomOrderFromCollectionStatus(
        tx.custom_order_id,
        gatewayStatus,
        gatewayPayload,
        tx.id
      );
    } else if (tx.order_id) {
      paymentStatus = await syncOrderFromCollectionStatus(
        tx.order_id,
        gatewayStatus,
        gatewayPayload,
        tx.id
      );
    } else {
      paymentStatus = statusResult.paymentStatus;
      await updatePaymentTransaction(tx.id, {
        status: paymentStatus,
        gateway_status: gatewayStatus,
        gateway_response: gatewayPayload,
      });
    }

    const accept = String(req.headers.accept || '');
    const wantsHtml = req.method === 'GET' || accept.includes('text/html');

    if (wantsHtml) {
      const cardUrls = getCardCheckoutUrls({
        orderId: tx.order_id || undefined,
        customOrderId: tx.custom_order_id || undefined,
        orderNumber: tx.customer_reference || undefined,
        refid,
      });
      const returnParams = new URLSearchParams(cardUrls.redirectUrl.split('?')[1] || '');
      returnParams.set('refid', refid);
      if (paymentStatus === 'paid') returnParams.set('status', 'SUCCESS');
      else if (paymentStatus === 'failed') returnParams.set('status', 'FAILED');
      const redirectTarget = `${cardUrls.redirectUrl.split('?')[0]}?${returnParams.toString()}`;
      return res.redirect(302, redirectTarget);
    }

    return res.status(200).json({ received: true, paymentStatus, refid });
  } catch (error) {
    console.error('XentriPay callback error:', error.message);
    return res.status(200).json({ received: true });
  }
}

export async function getXentriPayStatus(req, res) {
  const config = getXentriPayConfig();
  const reachable = config.isConfigured ? await checkXentriPayReachable() : { reachable: false };
  res.json({
    success: true,
    xentripayConfigured: config.isConfigured,
    gatewayReachable: reachable.reachable,
    gatewayError: reachable.reachable ? undefined : reachable.error,
    apiBase: config.apiBase,
    telecomProviders: TELECOM_PROVIDER_IDS,
    bankProviders: BANK_PROVIDER_IDS,
  });
}

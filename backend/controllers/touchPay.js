  import { pool } from '../db.js';
  import {
    getTouchPayConfig,
    getCallbackUrl,
    initiatePayIn,
    checkTouchPayGatewayReachable,
    mapGatewayStatusToPayment,
    extractCallbackOrderReference,
    extractCallbackStatus,
  } from '../services/touchPayService.js';
  import { notifyOrderPaid } from '../services/orderPaymentEmails.js';

  function resolveUserId(req) {
    const user = req.user;
    if (!user) return null;
    return user.id ?? user.ID ?? user.Name ?? null;
  }

  /** Public TouchPay Web fields (no passwords). */
  export async function getWebConfig(req, res) {
    try {
      const config = getTouchPayConfig();
      if (!config.isConfigured) {
        return res.status(503).json({
          success: false,
          message: 'TouchPay payment gateway is not configured on this server',
        });
      }

      const userId = resolveUserId(req);
      const { orderId } = req.params;
      const [rows] = await pool.execute(
        'SELECT id, order_number, total, currency, customer_first_name, customer_last_name, customer_email FROM orders WHERE id = ? AND user_id = ?',
        [orderId, userId]
      );

      if (!rows.length) {
        return res.status(404).json({ success: false, message: 'Order not found' });
      }

      const order = rows[0];
      res.json({
        success: true,
        config: {
          agencyCode: config.agencyCode,
          secureCode: config.secureCode,
          domain: config.domain,
          scriptUrl: config.scriptUrl,
        },
        order: {
          id: order.id,
          orderNumber: order.order_number,
          amount: Math.round(Number(order.total)),
          reference: order.order_number,
          customerName: `${order.customer_first_name} ${order.customer_last_name}`.trim(),
          customerEmail: order.customer_email,
        },
      });
    } catch (error) {
      console.error('TouchPay web config error:', error);
      res.status(500).json({ success: false, message: 'Failed to load payment configuration' });
    }
  }

  async function markOrderPaid(orderId, previousStatus) {
    await pool.execute(
      'UPDATE orders SET payment_status = ?, updated_at = NOW() WHERE id = ?',
      ['paid', orderId]
    );
    notifyOrderPaid(orderId, { previousStatus }).catch((err) =>
      console.error('Paid notification email error:', err.message)
    );
  }

  /** Initiate mobile money collection for an existing pending order. */
  export async function payIn(req, res) {
    try {
      const config = getTouchPayConfig();
      if (!config.isConfigured) {
        return res.status(503).json({
          success: false,
          message:
            'TouchPay is not configured on this server. Set TOUCHPAY_* in backend .env and restart the API.',
        });
      }

      const userId = resolveUserId(req);
      if (!userId) {
        return res.status(401).json({ success: false, message: 'Authentication required' });
      }

      const { orderId, phone, provider } = req.body;

      if (!orderId || !phone) {
        return res.status(400).json({
          success: false,
          message: 'orderId and phone are required',
        });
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

      const gateway = await checkTouchPayGatewayReachable();
      if (!gateway.reachable) {
        return res.status(503).json({
          success: false,
          gatewayReachable: false,
          message:
            'Cannot reach TouchPay from this server. Ask hosting to allow outbound HTTPS to apidist.gutouch.net and whitelist your server IP with Intouch.',
          detail: gateway.error || gateway.code,
        });
      }

      const previousStatus = order.payment_status || 'pending';

      const gatewayResponse = await initiatePayIn({
        idFromClient: order.order_number,
        amount: order.total,
        phone,
        provider: provider || 'mtn',
        customer: {
          email: order.customer_email,
          firstName: order.customer_first_name,
          lastName: order.customer_last_name,
        },
      });

      const gatewayStatus =
        gatewayResponse?.status ||
        gatewayResponse?.responseCode ||
        gatewayResponse?.code;
      const paymentStatus = mapGatewayStatusToPayment(gatewayStatus);

      if (paymentStatus === 'paid') {
        await markOrderPaid(order.id, previousStatus);
      }

      res.json({
        success: true,
        message:
          paymentStatus === 'paid'
            ? 'Payment completed successfully. A confirmation email has been sent.'
            : 'Payment initiated. Approve the prompt on your phone (MTN / Airtel).',
        paymentStatus,
        gateway: gatewayResponse,
        order: {
          id: order.id,
          orderNumber: order.order_number,
        },
      });
    } catch (error) {
      const isTimeout =
        error.name === 'AbortError' ||
        error.code === 'ETIMEDOUT' ||
        error.cause?.code === 'UND_ERR_CONNECT_TIMEOUT' ||
        /timeout|ETIMEDOUT|ECONNRESET/i.test(error.message || '');
      console.error('TouchPay pay-in error:', error.message, error.data || '');
      const status =
        error.status && error.status >= 400 && error.status < 600 ? error.status : isTimeout ? 504 : 500;
      res.status(status).json({
        success: false,
        message: isTimeout
          ? 'Payment gateway timed out. Your server may not reach apidist.gutouch.net — contact hosting or Intouch support.'
          : error.message || 'Failed to initiate mobile payment',
        ...(process.env.NODE_ENV !== 'production' && error.data ? { details: error.data } : {}),
      });
    }
  }

  /** TouchPay / Intouch payment callback (no auth). */
  export async function paymentCallback(req, res) {
    try {
      const body = req.body || {};
      const orderRef = extractCallbackOrderReference(body);
      const status = extractCallbackStatus(body);
      const paymentStatus = mapGatewayStatusToPayment(status);

      if (orderRef) {
        const [rows] = await pool.execute(
          'SELECT id, payment_status FROM orders WHERE order_number = ? LIMIT 1',
          [String(orderRef)]
        );

        if (rows.length) {
          const order = rows[0];
          const previousStatus = order.payment_status || 'pending';

          if (paymentStatus === 'paid' && order.payment_status !== 'paid') {
            await markOrderPaid(order.id, previousStatus);
          } else if (paymentStatus === 'failed' && order.payment_status === 'pending') {
            await pool.execute(
              'UPDATE orders SET payment_status = ?, updated_at = NOW() WHERE id = ?',
              ['failed', order.id]
            );
          }
        }
      }

      res.status(200).json({
        message: 'success',
        success: true,
        request_id: orderRef || body.requesttransactionid || null,
      });
    } catch (error) {
      console.error('TouchPay callback error:', error);
      res.status(200).json({
        message: 'success',
        success: true,
      });
    }
  }

  /** Health check for TouchPay configuration (authenticated). */
  export async function getPaymentStatus(req, res) {
    const config = getTouchPayConfig();
    const gateway = config.isConfigured ? await checkTouchPayGatewayReachable() : { reachable: false };
    res.json({
      success: true,
      touchpayConfigured: config.isConfigured,
      gatewayReachable: gateway.reachable,
      gatewayError: gateway.reachable ? undefined : gateway.error || gateway.code,
      callbackUrl: getCallbackUrl(),
    });
  }

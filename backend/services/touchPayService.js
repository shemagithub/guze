/**
 * Intouch / TouchPay API (Rwanda – GUZE RW)
 * @see https://developers.intouchgroup.net/documentation/PAYMENT/4
 * @see guze_project/src/pages/Checkout/PayIn_MOMO.json
 */

import https from 'node:https';
import { URL } from 'node:url';

const TOUCHPAY_API_BASE = (process.env.TOUCHPAY_API_BASE || 'https://apidist.gutouch.net').replace(
  /\/$/,
  ''
);
const REQUEST_TIMEOUT_MS = Number(process.env.TOUCHPAY_TIMEOUT_MS) || 25000;
const CONNECT_TIMEOUT_MS = Number(process.env.TOUCHPAY_CONNECT_TIMEOUT_MS) || 12000;
const PROBE_TIMEOUT_MS = Number(process.env.TOUCHPAY_PROBE_TIMEOUT_MS) || 8000;
const RETRY_ATTEMPTS = Math.min(3, Math.max(1, Number(process.env.TOUCHPAY_RETRY_ATTEMPTS) || 2));

/** IPv4 + keep-alive — avoids broken IPv6 routes on many cPanel hosts. */
const touchPayHttpsAgent = new https.Agent({
  family: 4,
  keepAlive: true,
  maxSockets: 10,
});

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function formatGatewayNetworkError(cause) {
  const code = cause?.code || cause?.cause?.code || '';
  const hint =
    code === 'ETIMEDOUT' || code === 'UND_ERR_CONNECT_TIMEOUT'
      ? 'Connection timed out. Your server may block outbound HTTPS to apidist.gutouch.net — ask hosting to allow it or whitelist your server IP with TouchPay.'
      : code === 'ENOTFOUND'
        ? 'DNS could not resolve apidist.gutouch.net.'
        : code === 'ECONNREFUSED'
          ? 'Connection refused by TouchPay host.'
          : 'Check firewall, DNS, and that TOUCHPAY_API_BASE is https://apidist.gutouch.net.';
  return `Cannot reach TouchPay gateway (${cause?.message || 'network error'}). ${hint}`;
}

/**
 * Low-level HTTPS call (Node https module — more reliable than fetch on shared hosting).
 */
function httpsPutJson(urlString, { headers, body }) {
  return new Promise((resolve, reject) => {
    const url = new URL(urlString);
    const payload = typeof body === 'string' ? body : JSON.stringify(body);
    const reqHeaders = {
      'Content-Type': 'application/json',
      Accept: 'application/json',
      ...headers,
      'Content-Length': Buffer.byteLength(payload),
    };

    const req = https.request(
      {
        protocol: url.protocol,
        hostname: url.hostname,
        port: url.port || 443,
        path: url.pathname + url.search,
        method: 'PUT',
        headers: reqHeaders,
        agent: touchPayHttpsAgent,
        family: 4,
      },
      (res) => {
        const chunks = [];
        res.on('data', (chunk) => chunks.push(chunk));
        res.on('end', () => {
          resolve({
            status: res.statusCode || 0,
            text: Buffer.concat(chunks).toString('utf8'),
          });
        });
      }
    );

    const connectTimer = setTimeout(() => {
      req.destroy();
      reject(Object.assign(new Error('Connect timeout'), { code: 'ETIMEDOUT' }));
    }, CONNECT_TIMEOUT_MS);

    const requestTimer = setTimeout(() => {
      req.destroy();
      reject(Object.assign(new Error('Request timeout'), { code: 'ETIMEDOUT' }));
    }, REQUEST_TIMEOUT_MS);

    req.on('error', (err) => {
      clearTimeout(connectTimer);
      clearTimeout(requestTimer);
      reject(err);
    });

    req.on('socket', (socket) => {
      socket.on('connect', () => {
        clearTimeout(connectTimer);
      });
    });

    req.on('close', () => {
      clearTimeout(requestTimer);
    });

    req.write(payload);
    req.end();
  });
}

async function gatewayPutWithRetry(urlString, options) {
  let lastError;
  for (let attempt = 1; attempt <= RETRY_ATTEMPTS; attempt++) {
    try {
      return await httpsPutJson(urlString, options);
    } catch (err) {
      lastError = err;
      const retryable =
        err.code === 'ETIMEDOUT' ||
        err.code === 'ECONNRESET' ||
        err.code === 'EPIPE' ||
        err.code === 'ECONNREFUSED' ||
        /fetch failed/i.test(err.message || '');
      if (!retryable || attempt === RETRY_ATTEMPTS) break;
      await sleep(2000 * attempt);
    }
  }
  throw lastError;
}

/** Quick connectivity probe (HEAD-style GET to API host). */
export async function checkTouchPayGatewayReachable() {
  return new Promise((resolve) => {
    const url = new URL(TOUCHPAY_API_BASE);
    const req = https.request(
      {
        hostname: url.hostname,
        port: url.port || 443,
        path: '/',
        method: 'GET',
        agent: touchPayHttpsAgent,
        family: 4,
        timeout: CONNECT_TIMEOUT_MS,
      },
      (res) => {
        res.resume();
        resolve({ reachable: true, status: res.statusCode });
      }
    );
    req.on('timeout', () => {
      req.destroy();
      resolve({ reachable: false, error: 'timeout' });
    });
    req.on('error', (err) => {
      resolve({ reachable: false, error: err.message, code: err.code });
    });
    req.setTimeout(PROBE_TIMEOUT_MS);
    req.end();
  });
}

const SERVICE_CODES = {
  mtn: 'RW_XP_PAIEMENTMARCHAND_MTN',
  airtel: 'RW_XP_PAIEMENTMARCHAND_AIRTEL',
};

export function getTouchPayConfig() {
  const agencyCode = process.env.TOUCHPAY_AGENCY_CODE || '';
  const loginAgent = process.env.TOUCHPAY_LOGIN_AGENT || '';
  const passwordAgent = process.env.TOUCHPAY_PASSWORD_AGENT || '';
  const basicAuth = process.env.TOUCHPAY_BASIC_AUTH || '';

  return {
    agencyCode,
    loginAgent,
    secureCode: process.env.TOUCHPAY_SECURE_CODE || '',
    domain: process.env.TOUCHPAY_DOMAIN || 'fincra.com',
    partnerId: process.env.TOUCHPAY_PARTNER_ID || '',
    scriptUrl:
      process.env.TOUCHPAY_WEB_SCRIPT_URL ||
      'https://touchpay.gutouch.com/touchpayv2/script/prod_touchpay-0.0.1.js',
    isConfigured: Boolean(agencyCode && loginAgent && passwordAgent && basicAuth),
  };
}

export function getCallbackUrl() {
  const base =
    process.env.BACKEND_PUBLIC_URL ||
    process.env.API_PUBLIC_URL ||
    'https://backend.guzekustomz.com';
  return `${base.replace(/\/$/, '')}/api/payments/touchpay/callback`;
}

/** Local format 07xxxxxxxx */
export function normalizeRwandaPhone(phone) {
  const digits = String(phone || '').replace(/\D/g, '');
  if (digits.startsWith('250') && digits.length >= 12) {
    return `0${digits.slice(3)}`;
  }
  if (digits.startsWith('25') && digits.length >= 11) {
    return `0${digits.slice(2)}`;
  }
  if (digits.startsWith('7') && digits.length === 9) {
    return `0${digits}`;
  }
  if (digits.startsWith('07')) {
    return digits;
  }
  return digits;
}

/** Intouch API expects MSISDN without leading + (e.g. 25078xxxxxxx). */
export function normalizeRwandaPhoneForApi(phone) {
  const local = normalizeRwandaPhone(phone);
  if (local.startsWith('0') && local.length >= 10) {
    return `250${local.slice(1)}`;
  }
  if (local.startsWith('250')) {
    return local;
  }
  return local;
}

export function resolveServiceCode(provider) {
  const key = String(provider || 'mtn').toLowerCase();
  return SERVICE_CODES[key] || SERVICE_CODES.mtn;
}

function pickGatewayMessage(data, fallback) {
  if (!data || typeof data !== 'object') return fallback;
  return (
    data.message ||
    data.error ||
    data.statusDescription ||
    data.description ||
    data.detail ||
    (Array.isArray(data.errors) ? data.errors.join(', ') : null) ||
    fallback
  );
}

function assertGatewaySuccess(data, httpStatus) {
  if (!data || typeof data !== 'object') return;

  const status = String(data.status || data.responseCode || '').toUpperCase();
  const explicitFail = ['FAILED', 'FAILURE', 'ERROR', 'REJECTED', 'CANCELLED', 'CANCELED'];
  if (explicitFail.includes(status)) {
    const err = new Error(pickGatewayMessage(data, `Payment declined (${status})`));
    err.status = 402;
    err.data = data;
    throw err;
  }

  if (data.success === false || data.success === 'false') {
    const err = new Error(pickGatewayMessage(data, 'Payment request rejected by gateway'));
    err.status = 402;
    err.data = data;
    throw err;
  }

  if (httpStatus >= 400) {
    const err = new Error(pickGatewayMessage(data, `Gateway HTTP ${httpStatus}`));
    err.status = httpStatus >= 500 ? 502 : httpStatus;
    err.data = data;
    throw err;
  }
}

/**
 * Pay In – collect from customer mobile wallet (MTN / Airtel).
 */
export async function initiatePayIn({
  idFromClient,
  amount,
  phone,
  provider,
  customer = {},
  callbackUrl,
}) {
  const config = getTouchPayConfig();
  if (!config.isConfigured) {
    const err = new Error(
      'TouchPay is not configured on the server. Add TOUCHPAY_* variables to backend .env and restart.'
    );
    err.status = 503;
    throw err;
  }

  const agency = config.agencyCode;
  const loginAgent = config.loginAgent;
  const passwordAgent = process.env.TOUCHPAY_PASSWORD_AGENT;
  const basicAuth = process.env.TOUCHPAY_BASIC_AUTH;
  const recipientNumber = normalizeRwandaPhoneForApi(phone);
  const destinataire = normalizeRwandaPhone(phone);
  const serviceCode = resolveServiceCode(provider);
  const callback = callbackUrl || getCallbackUrl();
  const amountInt = Math.max(1, Math.round(Number(amount) || 0));

  const url = `${TOUCHPAY_API_BASE}/apidist/sec/touchpayapi/${encodeURIComponent(agency)}/transaction?loginAgent=${encodeURIComponent(loginAgent)}&passwordAgent=${encodeURIComponent(passwordAgent)}`;

  const payload = {
    idFromClient: String(idFromClient),
    additionnalInfos: {
      recipientEmail: customer.email || '',
      recipientFirstName: customer.firstName || '',
      recipientLastName: customer.lastName || '',
      destinataire,
    },
    amount: amountInt,
    callback,
    recipientNumber,
    serviceCode,
  };

  let httpResult;
  try {
    httpResult = await gatewayPutWithRetry(url, {
      headers: {
        Authorization: `Basic ${basicAuth}`,
      },
      body: payload,
    });
  } catch (networkErr) {
    const err = new Error(formatGatewayNetworkError(networkErr));
    err.status = 504;
    err.code = networkErr.code;
    throw err;
  }

  const { status: httpStatus, text } = httpResult;

  let data;
  try {
    data = text ? JSON.parse(text) : {};
  } catch {
    data = { raw: text };
  }

  if (!response.ok) {
    const message = pickGatewayMessage(data, text || `TouchPay HTTP ${response.status}`);
    const err = new Error(message);
    err.status = httpStatus >= 500 ? 502 : httpStatus;
    err.data = data;
    throw err;
  }

  assertGatewaySuccess(data, httpStatus);
  return data;
}

/** Map gateway status to order payment_status. */
export function mapGatewayStatusToPayment(status) {
  const s = String(status || '').toUpperCase();
  if (['SUCCESS', 'SUCCESSFUL', 'COMPLETED', 'PAID', '200', 'OK'].includes(s)) {
    return 'paid';
  }
  if (
    ['INITIATED', 'PENDING', 'IN_PROGRESS', 'PROCESSING', 'SENT', 'ACCEPTED'].includes(s)
  ) {
    return 'pending';
  }
  if (['FAILED', 'FAILURE', 'CANCELLED', 'CANCELED', 'REJECTED', 'ERROR'].includes(s)) {
    return 'failed';
  }
  return 'pending';
}

export function extractCallbackOrderReference(body) {
  if (!body || typeof body !== 'object') return null;
  const raw =
    body.idFromClient ||
    body.requesttransactionid ||
    body.requestTransactionId ||
    body.partner_transaction_id ||
    body.partnerTransactionId ||
    body.orderNumber ||
    body.order_number ||
    null;
  if (!raw) return null;
  const str = String(raw);
  const match = str.match(/^(GUZE-\d+-[A-Z0-9]+)/i);
  return match ? match[1] : str;
}

export function extractCallbackStatus(body) {
  if (!body || typeof body !== 'object') return null;
  const nested = body.JSONPayload || body.jsonPayload || body.data || body;
  return (
    body.status ||
    body.responsecode ||
    body.responseCode ||
    nested?.status ||
    nested?.responsecode ||
    nested?.responseCode ||
    null
  );
}

/**
 * XentriPay Collections & Payouts API (Centrika)
 * @see XentriPay-API-Documentation-Collections-and-Payouts-1.0.pdf
 */

const REQUEST_TIMEOUT_MS = Number(process.env.XENTRIPAY_TIMEOUT_MS) || 25000;

export const TELECOM_PROVIDER_IDS = {
  mtn: '63510',
  airtel: '63514',
  spenn: '63509',
};

export const BANK_PROVIDER_IDS = {
  bk: '040',
  equity: '192',
  bpr: '400',
  boa: '900',
  access: '115',
  ecobank: '100',
  gt: '070',
  ncb: '025',
};

export function getXentriPayConfig() {
  const apiBase = (process.env.XENTRIPAY_API_BASE || 'https://xentripay.com').replace(/\/$/, '');
  const apiKey = (process.env.XENTRIPAY_API_KEY || '').trim();
  return {
    apiBase,
    apiKey,
    businessEmail: process.env.XENTRIPAY_BUSINESS_EMAIL || 'guzekustomz@gmail.com',
    businessName: process.env.XENTRIPAY_BUSINESS_NAME || 'Guze Kustomz',
    isConfigured: Boolean(apiKey),
  };
}

/** Local format 07xxxxxxxx (cnumber per XentriPay doc §3.5). */
export function normalizeRwandaPhone(phone) {
  const digits = String(phone || '').replace(/\D/g, '');
  if (!digits) return '';
  // 250 78x xxx xxx (country code) -> 0 78x xxx xxx
  if (digits.startsWith('250') && digits.length >= 12) return `0${digits.slice(3, 12)}`;
  // 25 78x xxx xxx (country code missing a leading 0) -> 0 78x xxx xxx
  if (digits.startsWith('25') && !digits.startsWith('250') && digits.length === 11) {
    return `0${digits.slice(2, 11)}`;
  }
  // 78x xxx xxx (9 digits, no leading 0) -> 0 78x xxx xxx
  if (digits.startsWith('7') && digits.length === 9) return `0${digits}`;
  // Already local 07x xxx xxx
  if (digits.startsWith('0')) return digits.slice(0, 10);
  return digits.slice(0, 10);
}

/** MSISDN with country code e.g. 250780371519 */
export function normalizeRwandaPhoneForApi(phone) {
  const local = normalizeRwandaPhone(phone);
  if (local.startsWith('0') && local.length >= 10) {
    return `250${local.slice(1)}`;
  }
  if (local.startsWith('250')) return local;
  return local;
}

export function isValidRwandaMobile(phone) {
  const local = normalizeRwandaPhone(phone);
  return /^07\d{8}$/.test(local);
}

/** XentriPay requires whole-number RWF; minimum collection is 100 RWF. */
export function resolveCollectionAmountRwf(amount) {
  const value = Math.round(Number(amount) || 0);
  if (!Number.isFinite(value) || value < 100) {
    const err = new Error('The minimum amount allowed for collection is 100 RWF.');
    err.status = 400;
    throw err;
  }
  return value;
}

/** Card & momo both require valid cnumber/msisdn per XentriPay API. */
export function resolveCollectionPhone(phone, method = 'momo') {
  const pmethod = resolveCollectionPaymentMethod(method);
  const raw = String(phone || '').trim();
  const local = normalizeRwandaPhone(raw);

  if (pmethod === 'momo') {
    if (!raw) {
      const err = new Error('Phone number is required for mobile money');
      err.status = 400;
      throw err;
    }
    if (!isValidRwandaMobile(local)) {
      const err = new Error(
        'Customer number must be exactly 10 digits (e.g. 0781234567)'
      );
      err.status = 400;
      throw err;
    }
    return local;
  }

  // Card (cc): MSISDN is required — use customer Rwanda number or business placeholder
  return isValidRwandaMobile(local) ? local : '0780000000';
}

export function assertCollectionInitiateSuccess(data) {
  if (!data || typeof data !== 'object') {
    const err = new Error('Empty response from XentriPay');
    err.status = 502;
    throw err;
  }

  const success = data.success;
  const retcode = data.retcode;
  const okSuccess = success === true || success === 1 || success === '1';
  const okRetcode = retcode === undefined || retcode === null || retcode === 0 || retcode === '0';

  if (!okSuccess || !okRetcode) {
    const err = new Error(
      data.message || data.reply || 'XentriPay could not start this payment. Please try again.'
    );
    err.status = 400;
    err.data = data;
    throw err;
  }
}

export function resolveTelecomProviderId(provider) {
  const key = String(provider || 'mtn').toLowerCase();
  return TELECOM_PROVIDER_IDS[key] || TELECOM_PROVIDER_IDS.mtn;
}

/** Read collection status from heterogeneous XentriPay payloads. */
export function extractCollectionGatewayStatus(payload) {
  if (!payload || typeof payload !== 'object') return null;

  const candidates = [
    payload.status,
    payload.paymentStatus,
    payload.payment_status,
    payload.gatewayStatus,
    payload.clearing_status,
    payload.data?.status,
    payload.data?.paymentStatus,
    payload.data?.payment_status,
    payload.data?.clearing_status,
    payload.collection?.status,
    payload.collectionStatus,
    payload.result,
    payload.transactionStatus,
  ];

  for (const value of candidates) {
    if (value !== undefined && value !== null && String(value).trim() !== '') {
      return value;
    }
  }

  if (payload.success === true || payload.success === 1 || payload.success === '1') {
    return 'INITIATED';
  }

  return null;
}

/** True when payload is a checkout/initiate response — funds not yet confirmed. */
export function isLikelyInitiateResponse(payload) {
  if (!payload || typeof payload !== 'object') return false;

  const clearing = String(
    payload.clearing_status || payload.data?.clearing_status || ''
  ).toUpperCase();
  if (['SUCCESS', 'SUCCESSFUL', 'COMPLETED', 'CLEARED', 'PAID'].includes(clearing)) {
    return false;
  }

  const momoRef =
    payload.mpesa_reference || payload.data?.mpesa_reference || payload.momo_reference;
  if (momoRef && String(momoRef).trim()) return false;

  const explicitStatus = String(
    payload.status ||
      payload.paymentStatus ||
      payload.payment_status ||
      payload.data?.status ||
      payload.data?.paymentStatus ||
      ''
  ).toUpperCase();
  if (['SUCCESS', 'SUCCESSFUL', 'COMPLETED', 'PAID', 'APPROVED'].includes(explicitStatus)) {
    return false;
  }

  const hasCheckoutUrl = Boolean(
    payload.paymentUrl ||
      payload.payment_url ||
      payload.redirecturl ||
      payload.redirectUrl ||
      payload.data?.paymentUrl ||
      payload.data?.redirecturl
  );
  if (hasCheckoutUrl) return true;

  if (payload.success === true || payload.success === 1 || payload.success === '1') {
    return true;
  }

  return false;
}

export function mapCollectionStatusToPayment(gatewayStatus, payload = null) {
  if (payload && isLikelyInitiateResponse(payload)) {
    return 'pending';
  }

  const extracted =
    gatewayStatus !== undefined && gatewayStatus !== null && String(gatewayStatus).trim() !== ''
      ? gatewayStatus
      : extractCollectionGatewayStatus(payload);

  const s = String(extracted || '').toUpperCase().trim();

  if (
    ['SUCCESS', 'SUCCESSFUL', 'COMPLETED', 'PAID', 'APPROVED', 'ACCEPTED'].includes(s)
  ) {
    return 'paid';
  }

  if (
    [
      'INITIATED',
      'PENDING',
      'IN_PROGRESS',
      'PROCESSING',
      'SENT',
      'AWAITING',
      'AWAITING_APPROVAL',
      'PROCESSING_PAYMENT',
      '0',
    ].includes(s)
  ) {
    return 'pending';
  }

  if (
    ['FAILED', 'FAILURE', 'CANCELLED', 'CANCELED', 'REJECTED', 'ERROR', 'DECLINED', 'EXPIRED', 'TIMEOUT', '2'].includes(
      s
    )
  ) {
    return 'failed';
  }

  if (payload && isCollectionPayloadPaid(payload)) {
    return 'paid';
  }

  // Unknown / in-flight — never treat as paid or failed without proof
  return 'pending';
}

/** Resolve refid used for status polling (gateway may echo our customer reference). */
export function resolveCollectionRefid(gatewayResponse, customerReference) {
  return (
    gatewayResponse?.refid ||
    gatewayResponse?.refId ||
    gatewayResponse?.rid ||
    gatewayResponse?.reference ||
    gatewayResponse?.authkey ||
    gatewayResponse?.tid ||
    gatewayResponse?.data?.refid ||
    gatewayResponse?.data?.refId ||
    gatewayResponse?.data?.rid ||
    gatewayResponse?.data?.authkey ||
    customerReference ||
    null
  );
}

/** True only when gateway confirms funds were collected (not merely initiated). */
export function isCollectionPayloadPaid(payload) {
  if (!payload || typeof payload !== 'object') return false;
  if (isLikelyInitiateResponse(payload)) return false;

  const clearing = String(
    payload.clearing_status || payload.data?.clearing_status || ''
  ).toUpperCase();
  if (['SUCCESS', 'SUCCESSFUL', 'COMPLETED', 'CLEARED', 'PAID'].includes(clearing)) {
    return true;
  }

  const momoRef =
    payload.mpesa_reference || payload.data?.mpesa_reference || payload.momo_reference;
  if (momoRef && String(momoRef).trim()) return true;

  const explicitStatus = String(
    payload.status ||
      payload.paymentStatus ||
      payload.payment_status ||
      payload.gatewayStatus ||
      payload.data?.status ||
      payload.data?.paymentStatus ||
      payload.transactionStatus ||
      ''
  ).toUpperCase();

  if (
    ['SUCCESS', 'SUCCESSFUL', 'COMPLETED', 'PAID', 'APPROVED', 'ACCEPTED'].includes(explicitStatus)
  ) {
    return true;
  }

  return false;
}

export function collectionStatusLookupIds(tx, customerReference = null) {
  const ids = [
    tx?.gateway_refid,
    tx?.customer_reference,
    tx?.internal_ref,
    tx?.gateway_tid,
    customerReference,
  ]
    .map((v) => (v === undefined || v === null ? '' : String(v).trim()))
    .filter(Boolean);

  try {
    const stored =
      typeof tx?.gateway_response === 'string'
        ? JSON.parse(tx.gateway_response)
        : tx?.gateway_response;
    if (stored?.refid) ids.push(String(stored.refid));
    if (stored?.rid) ids.push(String(stored.rid));
  } catch {
    /* ignore */
  }

  return [...new Set(ids)];
}

/** Poll XentriPay using every known reference for a transaction. */
export async function resolveCollectionStatusForTransaction(tx, customerReference = null) {
  let storedResponse = null;
  try {
    storedResponse =
      typeof tx?.gateway_response === 'string'
        ? JSON.parse(tx.gateway_response)
        : tx?.gateway_response;
  } catch {
    storedResponse = null;
  }

  if (storedResponse && isCollectionPayloadPaid(storedResponse) && !isLikelyInitiateResponse(storedResponse)) {
    return {
      refid: tx?.gateway_refid || tx?.customer_reference || customerReference,
      gatewayStatus: extractCollectionGatewayStatus(storedResponse),
      payload: storedResponse,
      paymentStatus: 'paid',
    };
  }

  const candidates = collectionStatusLookupIds(tx, customerReference);
  let last = {
    refid: candidates[0] || null,
    gatewayStatus: null,
    payload: storedResponse,
    paymentStatus: 'pending',
  };

  for (const refid of candidates) {
    try {
      const payload = await getCollectionStatus(refid);
      const gatewayStatus = extractCollectionGatewayStatus(payload);
      const paymentStatus = mapCollectionStatusToPayment(gatewayStatus, payload);
      last = { refid, gatewayStatus, payload, paymentStatus };
      if (paymentStatus === 'paid') {
        return { ...last, paymentStatus: 'paid' };
      }
      if (isCollectionPayloadPaid(payload)) {
        return { ...last, paymentStatus: 'paid' };
      }
    } catch (error) {
      last = { ...last, refid, lookupError: error.message };
    }
  }

  return last;
}

export function mapPayoutStatusToInternal(status) {
  const s = String(status || '').toUpperCase();
  if (['SUCCESS', 'SUCCESSFUL', 'COMPLETED'].includes(s)) return 'completed';
  if (['FAILED', 'FAILURE', 'REVERSED'].includes(s)) return 'failed';
  return 'pending';
}

async function xentriPayRequest(method, path, { body } = {}) {
  const config = getXentriPayConfig();
  if (!config.isConfigured) {
    const err = new Error('XentriPay is not configured. Set XENTRIPAY_API_KEY in backend .env');
    err.status = 503;
    throw err;
  }

  const url = `${config.apiBase}${path.startsWith('/') ? path : `/${path}`}`;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  try {
    const res = await fetch(url, {
      method,
      headers: {
        'Content-Type': 'application/json',
        'X-XENTRIPAY-KEY': config.apiKey,
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
      signal: controller.signal,
    });

    const text = await res.text();
    let data;
    try {
      data = text ? JSON.parse(text) : {};
    } catch {
      data = { raw: text };
    }

    if (!res.ok) {
      const err = new Error(data.message || data.error || `XentriPay HTTP ${res.status}`);
      err.gatewayStatus = res.status;
      // Never forward gateway 401/403 as client 401 (confuses admin session auth)
      err.status =
        res.status === 401 || res.status === 403
          ? 503
          : res.status >= 500
            ? 502
            : res.status;
      err.data = data;
      throw err;
    }

    return data;
  } catch (error) {
    if (error.name === 'AbortError') {
      const err = new Error('XentriPay request timed out');
      err.status = 504;
      throw err;
    }
    throw error;
  } finally {
    clearTimeout(timer);
  }
}

export function resolveCollectionPaymentMethod(method) {
  const key = String(method || 'momo').toLowerCase();
  if (['card', 'cc', 'visa', 'mastercard', 'master'].includes(key)) return 'cc';
  if (key === 'spenn') return 'spenn';
  return 'momo';
}

/** XentriPay card checkout requires HTTPS redirect URLs (localhost is rejected). */
export function getCardCheckoutUrls({ orderId, orderNumber, customOrderId, refid } = {}) {
  const configured = (process.env.XENTRIPAY_CARD_RETURN_URL || '').trim();
  const storefront = (process.env.STOREFRONT_URL || '').trim();
  const frontend = (process.env.FRONTEND_URL || '').trim();
  let frontendBase =
    configured ||
    storefront ||
    (frontend && !frontend.includes('localhost') ? frontend : '') ||
    'https://guzekustomz.com';
  frontendBase = frontendBase.replace(/\/$/, '');

  const backendBase = (process.env.BACKEND_PUBLIC_URL || 'https://backend.guzekustomz.com').replace(
    /\/$/,
    ''
  );

  const params = new URLSearchParams();
  if (customOrderId) {
    params.set('customOrderId', String(customOrderId));
  } else if (orderId) {
    params.set('orderId', String(orderId));
  }
  if (orderNumber) params.set('orderNumber', String(orderNumber));
  if (refid) params.set('refid', String(refid));

  return {
    redirectUrl: `${frontendBase}/payment-return?${params.toString()}`,
    returnUrl: `${backendBase}/api/payments/xentripay/callback`,
  };
}

export function extractCollectionPaymentUrl(data) {
  const candidates = [
    data?.url,
    data?.paymentUrl,
    data?.redirectUrl,
    data?.redirecturl,
    data?.checkoutUrl,
    data?.data?.url,
  ];
  for (const candidate of candidates) {
    const url = String(candidate || '').trim();
    if (url && url !== ' ' && /^https?:\/\//i.test(url)) {
      return url;
    }
  }
  return null;
}

/** Initiate a collection (mobile money or card). */
export async function initiateCollection({
  email,
  cname,
  amount,
  phone,
  pmethod = 'momo',
  chargesIncluded = 'true',
  redirectUrl,
  returnUrl,
  customerReference,
  details,
}) {
  const config = getXentriPayConfig();
  const resolvedMethod = resolveCollectionPaymentMethod(pmethod);
  const localPhone = resolveCollectionPhone(phone, resolvedMethod);
  const cnumber = localPhone;
  const msisdn = normalizeRwandaPhoneForApi(localPhone);
  const amountInt = resolveCollectionAmountRwf(amount);

  const body = {
    email: (email || config.businessEmail || '').trim() || config.businessEmail,
    cname: (cname || config.businessName || 'Customer').trim().slice(0, 120),
    amount: amountInt,
    currency: 'RWF',
    pmethod: resolvedMethod,
    chargesIncluded: String(chargesIncluded),
    cnumber,
    msisdn,
  };

  if (customerReference) {
    body.refid = String(customerReference);
    body.details = details || `Order ${customerReference}`;
  }

  if (resolvedMethod === 'cc') {
    if (!redirectUrl || !/^https:\/\//i.test(String(redirectUrl))) {
      const err = new Error(
        'Card payments require a public HTTPS return URL. Set STOREFRONT_URL or XENTRIPAY_CARD_RETURN_URL in backend .env.'
      );
      err.status = 503;
      throw err;
    }
    body.redirecturl = redirectUrl;
    if (returnUrl) body.returl = returnUrl;
  }

  const response = await xentriPayRequest('POST', '/api/collections/initiate', { body });
  assertCollectionInitiateSuccess(response);
  return response;
}

/** Check collection status by refid. */
export async function getCollectionStatus(refid) {
  return xentriPayRequest('GET', `/api/collections/status/${encodeURIComponent(refid)}`);
}

/** Create a payout / payment request. */
export async function createPayout({
  customerReference,
  telecomProviderId,
  msisdn,
  name,
  amount,
  currency = 'RWF',
}) {
  const localMsisdn = normalizeRwandaPhone(msisdn);
  const amountInt = Math.max(1, Math.round(Number(amount) || 0));

  return xentriPayRequest('POST', '/api/payment-requests', {
    body: {
      customerReference,
      telecomProviderId: String(telecomProviderId),
      msisdn: localMsisdn,
      name,
      transactionType: 'PAYOUT',
      currency,
      amount: amountInt,
    },
  });
}

/** Check payout status by customer reference. */
export async function getPayoutStatus(customerRef) {
  return xentriPayRequest(
    'GET',
    `/api/payment-requests/check-status?customerRef=${encodeURIComponent(customerRef)}`
  );
}

/**
 * Validate mobile/bank account holder name (doc §4.9).
 * Mobile-money numbers are normalized to local 07xxxxxxxx; bank account numbers
 * are sent as-is (only stripped of spaces) so they are never truncated.
 */
export async function validateAccountName({ accountNumber, bankId }) {
  const id = String(bankId || '').trim();
  const isTelecom = Object.values(TELECOM_PROVIDER_IDS).includes(id);
  const rawDigits = String(accountNumber || '').replace(/\s+/g, '').trim();
  const account = isTelecom ? normalizeRwandaPhone(accountNumber) : rawDigits;

  return xentriPayRequest('POST', '/api/payment-requests/validate-name', {
    body: {
      accountNumber: account,
      bankId: id,
    },
  });
}

/** Unwrap common XentriPay envelope shapes before reading wallet fields. */
function unwrapWalletPayload(raw) {
  if (!raw || typeof raw !== 'object') return raw;
  if (raw.wallet && typeof raw.wallet === 'object') return raw.wallet;
  if (raw.data && typeof raw.data === 'object' && !Array.isArray(raw.data)) {
    if (raw.data.wallet && typeof raw.data.wallet === 'object') return raw.data.wallet;
    return raw.data;
  }
  if (raw.result && typeof raw.result === 'object') return raw.result;
  return raw;
}

/** Parse XentriPay wallet payload into a stable shape for admin UI. */
export function normalizeWalletResponse(raw) {
  const payload = unwrapWalletPayload(raw);
  if (!payload || typeof payload !== 'object') {
    const err = new Error('Invalid wallet response from XentriPay');
    err.status = 502;
    throw err;
  }

  const balanceSource =
    payload.balance ??
    payload.availableBalance ??
    payload.available_balance ??
    payload.walletBalance ??
    payload.wallet_balance ??
    payload.currentBalance ??
    payload.amount ??
    '0';
  const balanceDigits = String(balanceSource).replace(/[^\d.-]/g, '');
  const balance = Number.parseFloat(balanceDigits);
  const currency = String(payload.currency || payload.currencyCode || 'RWF').toUpperCase();

  return {
    walletId: payload.walletId ?? payload.wallet_id ?? payload.id ?? null,
    businessAccountId: payload.businessAccountId ?? payload.business_account_id ?? null,
    businessName:
      payload.businessName ||
      payload.business_name ||
      payload.name ||
      getXentriPayConfig().businessName ||
      'Business wallet',
    balance: Number.isFinite(balance) ? balance : 0,
    balanceRaw: String(balanceSource),
    currency,
    active: payload.active !== false,
    fetchedAt: new Date().toISOString(),
  };
}

/** Get merchant wallet balance. Production uses GET; sandbox may differ. */
export async function getWalletBalance() {
  let raw;
  try {
    raw = await xentriPayRequest('GET', '/api/wallets/my-business');
  } catch (error) {
    if (error.gatewayStatus === 405 || error.gatewayStatus === 500) {
      raw = await xentriPayRequest('POST', '/api/wallets/my-business', { body: {} });
    } else {
      throw error;
    }
  }
  return normalizeWalletResponse(raw);
}

export async function checkXentriPayReachable() {
  const config = getXentriPayConfig();
  if (!config.isConfigured) {
    return { reachable: false, error: 'not_configured' };
  }
  try {
    await getWalletBalance();
    return { reachable: true };
  } catch (error) {
    return { reachable: false, error: error.message, status: error.status };
  }
}

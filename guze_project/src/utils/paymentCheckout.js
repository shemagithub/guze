import { API_BASE_URL } from '~config/api';
import { apiFetch } from '~utils/apiClient';

const BROADCAST_CHANNEL = 'guze-payment';
const STORAGE_KEY = 'guze_payment_event';

export const FAST_POLL_MS = 2000;
export const SLOW_POLL_MS = 5000;
export const FAST_POLL_ATTEMPTS = 20;
export const INITIAL_POLL_MS = 1500;
export const STATUS_POLL_MAX = 48;
export const AUTO_CONTINUE_MS = 3500;

let broadcastChannel = null;

function getBroadcastChannel() {
  if (typeof BroadcastChannel === 'undefined') return null;
  if (!broadcastChannel) broadcastChannel = new BroadcastChannel(BROADCAST_CHANNEL);
  return broadcastChannel;
}

/** Notify other tabs (checkout page) that payment succeeded. */
export function notifyPaymentSuccess(payload = {}) {
  const data = { type: 'payment:paid', ts: Date.now(), ...payload };
  try {
    getBroadcastChannel()?.postMessage(data);
  } catch {
    /* ignore */
  }
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    /* ignore */
  }
  try {
    if (window.opener && !window.opener.closed) {
      window.opener.postMessage({ type: 'guze-payment-paid', ...payload }, window.location.origin);
    }
  } catch {
    /* ignore */
  }
}

/** Listen for payment success from PaymentReturn or other tabs. */
export function subscribePaymentSuccess(handler) {
  const onChannelMessage = (event) => {
    if (event?.data?.type === 'payment:paid') handler(event.data);
  };
  const onStorage = (event) => {
    if (event.key !== STORAGE_KEY || !event.newValue) return;
    try {
      const data = JSON.parse(event.newValue);
      if (data?.type === 'payment:paid') handler(data);
    } catch {
      /* ignore */
    }
  };
  const onWindowMessage = (event) => {
    if (event.origin !== window.location.origin) return;
    if (event.data?.type === 'guze-payment-paid') handler(event.data);
  };

  const channel = getBroadcastChannel();
  channel?.addEventListener('message', onChannelMessage);
  window.addEventListener('storage', onStorage);
  window.addEventListener('message', onWindowMessage);

  return () => {
    channel?.removeEventListener('message', onChannelMessage);
    window.removeEventListener('storage', onStorage);
    window.removeEventListener('message', onWindowMessage);
  };
}

export function openCardCheckoutPlaceholder() {
  const popup = window.open('about:blank', '_blank');
  if (!popup) return null;

  try {
    popup.document.open();
    popup.document.write(`<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>Loading XentriPay checkout</title>
  <style>
    body { margin: 0; min-height: 100vh; display: flex; align-items: center; justify-content: center;
      font-family: system-ui, sans-serif; background: #FEF7DD; color: #3F4491; }
    .box { text-align: center; padding: 2rem; }
    .spinner { width: 40px; height: 40px; border: 4px solid #e5e7eb; border-top-color: #3F4491;
      border-radius: 50%; animation: spin 0.8s linear infinite; margin: 0 auto 1rem; }
    @keyframes spin { to { transform: rotate(360deg); } }
  </style>
</head>
<body>
  <div class="box">
    <div class="spinner"></div>
    <p>Connecting to XentriPay secure checkout…</p>
  </div>
</body>
</html>`);
    popup.document.close();
  } catch {
    /* ignore */
  }

  return popup;
}

export function navigateCardCheckoutWindow(popup, url) {
  const checkoutUrl = String(url || '').trim();
  if (!checkoutUrl) return false;

  if (popup && !popup.closed) {
    popup.location.href = checkoutUrl;
    return true;
  }

  const next = window.open(checkoutUrl, '_blank', 'noopener,noreferrer');
  return Boolean(next);
}

export function closeCardCheckoutWindow(popup) {
  if (popup && !popup.closed) {
    try {
      popup.close();
    } catch {
      /* ignore */
    }
  }
}

/** Rwanda local format 07xxxxxxxx — mirrors backend normalizeRwandaPhone. */
export function normalizeMobilePhone(raw) {
  const digits = String(raw || '').replace(/\D/g, '');
  if (!digits) return '';
  if (digits.startsWith('250') && digits.length >= 12) return `0${digits.slice(3, 12)}`;
  if (digits.startsWith('25') && !digits.startsWith('250') && digits.length === 11) {
    return `0${digits.slice(2, 11)}`;
  }
  if (digits.startsWith('7') && digits.length === 9) return `0${digits}`;
  if (digits.startsWith('0')) return digits.slice(0, 10);
  return digits.slice(0, 10);
}

export function isValidRwandaMobile(phone) {
  const local = normalizeMobilePhone(phone);
  return /^07\d{8}$/.test(local);
}

/** Open XentriPay card checkout in a new tab; parent page stays open for status polling. */
export function launchCardCheckoutInNewTab(paymentUrl, context = {}, existingPopup = null) {
  const checkoutUrl = String(paymentUrl || '').trim();
  if (!checkoutUrl) return { ok: false, blocked: false, checkoutUrl: '' };

  try {
    sessionStorage.setItem(
      'guze_card_checkout',
      JSON.stringify({ ...context, startedAt: Date.now() })
    );
  } catch {
    /* ignore */
  }

  const opened = navigateCardCheckoutWindow(existingPopup, checkoutUrl);
  if (!opened) {
    return { ok: false, blocked: true, checkoutUrl };
  }
  return { ok: true, blocked: false, checkoutUrl };
}

/** Same-tab redirect to XentriPay card checkout (fallback when popups are blocked). */
export function redirectToCardCheckout(paymentUrl, context = {}) {
  const checkoutUrl = String(paymentUrl || '').trim();
  if (!checkoutUrl) return false;

  try {
    sessionStorage.setItem(
      'guze_card_checkout',
      JSON.stringify({ ...context, startedAt: Date.now() })
    );
  } catch {
    /* ignore */
  }

  window.location.assign(checkoutUrl);
  return true;
}

export function getPollIntervalMs(attempt) {
  if (attempt <= 5) return INITIAL_POLL_MS;
  return attempt <= FAST_POLL_ATTEMPTS ? FAST_POLL_MS : SLOW_POLL_MS;
}

/** Always hit the gateway sync endpoint so status reflects real money movement. */
export function shouldSyncPaymentStatus() {
  return true;
}

/** When the XentriPay tab closes, run an immediate status check. */
export function watchCardCheckoutPopup(popup, onClosed) {
  if (!popup || typeof onClosed !== 'function') return () => {};

  let fired = false;
  const timer = setInterval(() => {
    try {
      if (popup.closed && !fired) {
        fired = true;
        clearInterval(timer);
        onClosed();
      }
    } catch {
      if (!fired) {
        fired = true;
        clearInterval(timer);
        onClosed();
      }
    }
  }, 400);

  return () => clearInterval(timer);
}

function isPaidPaymentPayload(data) {
  return data?.paymentStatus === 'paid' || data?.customOrder?.payment_status === 'paid';
}

/**
 * Poll XentriPay until payment is confirmed, failed, or timed out.
 * @returns {() => void} stop polling
 */
export function startPaymentPolling({
  type = 'order',
  id,
  token,
  cardPopup = null,
  maxAttempts = STATUS_POLL_MAX,
  onPaid,
  onFailed,
  onTimeout,
  onTick,
}) {
  let attempt = 0;
  let timer = null;
  let stopped = false;

  const stop = () => {
    stopped = true;
    if (timer) {
      clearTimeout(timer);
      timer = null;
    }
  };

  const runOnce = async () => {
    if (stopped || !id || !token) return;

    attempt += 1;
    onTick?.(attempt);

    try {
      const fetcher =
        type === 'custom-order' ? fetchCustomOrderPaymentStatus : fetchOrderPaymentStatus;
      const { response, data } = await fetcher(id, token, { sync: shouldSyncPaymentStatus() });

      if (response.ok && data?.success) {
        if (isPaidPaymentPayload(data)) {
          stop();
          onPaid?.(data);
          return;
        }
        if (data.paymentStatus === 'failed') {
          stop();
          onFailed?.(data);
          return;
        }
      }
    } catch {
      /* retry */
    }

    if (attempt >= maxAttempts) {
      stop();
      onTimeout?.();
      return;
    }

    timer = setTimeout(runOnce, getPollIntervalMs(attempt));
  };

  const unwatchPopup = watchCardCheckoutPopup(cardPopup, () => {
    if (!stopped) runOnce();
  });

  runOnce();

  return () => {
    stop();
    unwatchPopup();
  };
}

export async function checkPaymentStatusOnce({ type = 'order', id, token } = {}) {
  if (!id || !token) return { ok: false, paid: false, failed: false, data: null };

  const fetcher =
    type === 'custom-order' ? fetchCustomOrderPaymentStatus : fetchOrderPaymentStatus;
  const { response, data } = await fetcher(id, token, { sync: true });

  return {
    ok: response.ok && data?.success,
    paid: isPaidPaymentPayload(data),
    failed: data?.paymentStatus === 'failed',
    data,
  };
}

export async function fetchOrderPaymentStatus(orderId, token, { sync = false } = {}) {
  const url = sync
    ? `${API_BASE_URL}/payments/xentripay/order/${orderId}/sync`
    : `${API_BASE_URL}/payments/xentripay/collection-status/${orderId}`;
  return apiFetch(url, {
    method: sync ? 'POST' : 'GET',
    headers: { Authorization: `Bearer ${token}` },
  });
}

export async function fetchCustomOrderPaymentStatus(customOrderId, token, { sync = false } = {}) {
  const url = sync
    ? `${API_BASE_URL}/payments/xentripay/custom-order/${customOrderId}/sync`
    : `${API_BASE_URL}/payments/xentripay/custom-order/collection-status/${customOrderId}`;
  return apiFetch(url, {
    method: sync ? 'POST' : 'GET',
    headers: { Authorization: `Bearer ${token}` },
  });
}

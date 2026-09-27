/** True when customer still owes payment on a quoted custom order. */
export function isCustomOrderPaymentDue(order) {
  if (!order) return false;
  const amount = Number(order.quoted_price);
  if (!Number.isFinite(amount) || amount <= 0) return false;
  if (order.payment_status === 'paid') return false;
  if (order.status === 'cancelled' || order.status === 'completed') return false;
  return order.status === 'awaiting_payment' || order.payment_status === 'awaiting_payment';
}

/** Status label for UI after payment (never show awaiting_payment once paid). */
export function getCustomOrderDisplayStatus(order) {
  if (!order) return 'pending';
  if (order.payment_status === 'paid') {
    if (
      order.status === 'awaiting_payment' ||
      order.status === 'reviewing' ||
      order.status === 'pending'
    ) {
      return 'in_progress';
    }
  }
  return order.status || 'pending';
}

export function formatCustomOrderAmount(order, convertFromRwf, currency) {
  const amount = Number(order?.quoted_price);
  const orderCurrency = String(order?.currency || 'RWF').toUpperCase();
  if (!Number.isFinite(amount)) return '—';
  if (orderCurrency === 'RWF' && currency && currency !== 'RWF' && convertFromRwf) {
    const converted = convertFromRwf(amount);
    try {
      return new Intl.NumberFormat(undefined, {
        style: 'currency',
        currency,
        maximumFractionDigits: 2,
      }).format(converted);
    } catch {
      return `${currency} ${converted.toLocaleString()}`;
    }
  }
  if (orderCurrency === 'RWF') {
    return `${Math.round(amount).toLocaleString('en-US')} FRW`;
  }
  return `${Math.round(amount).toLocaleString('en-US')} ${orderCurrency}`;
}

export function customOrderStatusBadge(status) {
  const s = String(status || 'pending').toLowerCase();
  if (s === 'completed') return { bg: 'bg-green-100', text: 'text-green-800' };
  if (s === 'in_progress' || s === 'processing') return { bg: 'bg-blue-100', text: 'text-blue-800' };
  if (s === 'awaiting_payment') return { bg: 'bg-orange-100', text: 'text-orange-800' };
  if (s === 'cancelled' || s === 'rejected') return { bg: 'bg-red-100', text: 'text-red-800' };
  if (s === 'reviewing' || s === 'quoted') return { bg: 'bg-purple-100', text: 'text-purple-800' };
  return { bg: 'bg-gray-100', text: 'text-gray-700' };
}

export function parseCustomOrderImages(order) {
  if (Array.isArray(order?.images)) return order.images.filter(Boolean);
  try {
    const parsed = JSON.parse(order?.images || '[]');
    return Array.isArray(parsed) ? parsed.filter(Boolean) : [];
  } catch {
    return [];
  }
}

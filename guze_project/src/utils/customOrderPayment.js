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
    if (order.status === 'awaiting_payment' || order.status === 'reviewing' || order.status === 'pending') {
      return 'in_progress';
    }
  }
  return order.status || 'pending';
}

const DISMISS_KEY = 'guze_custom_quote_reminder_dismissed_ids';

export function getDismissedQuoteOrderIds() {
  try {
    const raw = sessionStorage.getItem(DISMISS_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.map(Number).filter(Boolean) : [];
  } catch {
    return [];
  }
}

export function dismissQuoteOrderIds(orderIds) {
  const existing = new Set(getDismissedQuoteOrderIds());
  orderIds.forEach((id) => existing.add(Number(id)));
  sessionStorage.setItem(DISMISS_KEY, JSON.stringify([...existing]));
}

export function filterUndismissedUnpaidOrders(orders) {
  const dismissed = new Set(getDismissedQuoteOrderIds());
  return orders.filter((o) => isCustomOrderPaymentDue(o) && !dismissed.has(Number(o.id)));
}

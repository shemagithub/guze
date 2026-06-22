/**
 * TouchPay Web (card) – loads vendor script and opens payment UI.
 * @see guze_project/src/pages/Checkout/testTouchPayWeb.html
 */

export function loadTouchPayScript(scriptUrl) {
  return new Promise((resolve, reject) => {
    if (typeof window !== 'undefined' && typeof window.sendPaymentInfos === 'function') {
      resolve();
      return;
    }

    const existing = document.querySelector('script[data-touchpay-script]');
    if (existing) {
      existing.addEventListener('load', () => resolve());
      existing.addEventListener('error', () => reject(new Error('Failed to load TouchPay script')));
      return;
    }

    const script = document.createElement('script');
    script.src = scriptUrl;
    script.type = 'text/javascript';
    script.dataset.touchpayScript = 'true';
    script.onload = () => resolve();
    script.onerror = () => reject(new Error('Failed to load TouchPay script'));
    document.body.appendChild(script);
  });
}

/**
 * Opens TouchPay Web checkout for card payments.
 */
export async function openTouchPayWeb({ config, order }) {
  await loadTouchPayScript(config.scriptUrl);

  if (typeof window.sendPaymentInfos !== 'function') {
    throw new Error('TouchPay payment script is not available');
  }

  const reference = order.reference || order.orderNumber || String(Date.now());
  const amount = Math.round(Number(order.amount) || 0);
  const customerName = order.customerName || '';

  window.sendPaymentInfos(
    reference,
    config.agencyCode,
    config.secureCode,
    config.domain,
    '',
    '',
    amount,
    reference,
    customerName,
    order.customerEmail || '',
    String(order.id || ''),
    'checkout'
  );
}

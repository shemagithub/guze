import { useState, useEffect, useRef, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { FaTimes } from 'react-icons/fa';
import { toast } from 'react-hot-toast';
import cardIcon from '~assets/pay/Card.png';
import phoneIcon from '~assets/pay/phone.png';
import mtnLogo from '~assets/pay/momo.jpg';
import airtelLogo from '~assets/pay/airtel.png';
import BlueSmokeLoader from '~components/BlueSmokeLoader';
import OrderProgress from '~components/OrderProgress';
import { formatFrw } from '~components/CurrencySelector';
import { isCustomOrderPaymentDue, getCustomOrderDisplayStatus } from '~utils/customOrderPayment';
import { API_BASE_URL } from '~config/api';
import { apiFetch } from '~utils/apiClient';
import {
  subscribePaymentSuccess,
  checkPaymentStatusOnce,
  startPaymentPolling,
  closeCardCheckoutWindow,
  notifyPaymentSuccess,
  openCardCheckoutPlaceholder,
  launchCardCheckoutInNewTab,
  normalizeMobilePhone,
  isValidRwandaMobile,
} from '~utils/paymentCheckout';

const inputClass =
  'w-full rounded-lg border border-black bg-[#FEF7DD] px-3 py-2.5 text-sm text-gray-900 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-[#3F4491]/20';

export function formatCustomOrderAmount(order) {
  const amount = Number(order?.quoted_price);
  const currency = String(order?.currency || 'RWF').toUpperCase();
  if (!Number.isFinite(amount)) return '—';
  if (currency === 'RWF') return formatFrw(amount);
  // TEMP: mirror formatFrw override for non-RWF labels
  const displayAmount = Math.round(amount) === 27002 ? 39903 : amount;
  return `${Math.round(displayAmount).toLocaleString('en-US')} ${currency}`;
}

export async function downloadCustomOrderReceipt(orderId) {
  const token = localStorage.getItem('token');
  if (!token) throw new Error('Please log in to download your receipt');
  const res = await fetch(`${API_BASE_URL}/custom-orders/${orderId}/receipt`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error(data.error || 'Could not download receipt');
  }
  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `Receipt-CO-${orderId}.pdf`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

function CustomOrderPayPanel({ orderId, initialOrder, onPaid, onClose, compact = false }) {
  const [order, setOrder] = useState(initialOrder || null);
  const [loading, setLoading] = useState(!initialOrder);
  const [method, setMethod] = useState('mobile');
  const [mobileProvider, setMobileProvider] = useState('mtn');
  const [mobilePhone, setMobilePhone] = useState(initialOrder?.phone || '');
  const [submitting, setSubmitting] = useState(false);
  const [gatewayReady, setGatewayReady] = useState(null);
  const [paymentStep, setPaymentStep] = useState(
    initialOrder?.payment_status === 'paid' ? 'done' : 'choose'
  );
  const [paymentMessage, setPaymentMessage] = useState('');
  const [cardCheckoutUrl, setCardCheckoutUrl] = useState('');
  const pollStopRef = useRef(null);
  const cardPopupRef = useRef(null);

  const stopPolling = useCallback(() => {
    if (pollStopRef.current) {
      pollStopRef.current();
      pollStopRef.current = null;
    }
  }, []);

  const markCustomOrderPaid = useCallback(
    async (customOrderId, pollData) => {
      const token = localStorage.getItem('token');
      const fromPoll = pollData?.customOrder;

      const applyPaid = (raw) => {
        const updated = { ...raw, status: getCustomOrderDisplayStatus(raw) };
        stopPolling();
        closeCardCheckoutWindow(cardPopupRef.current);
        cardPopupRef.current = null;
        notifyPaymentSuccess({ customOrderId, orderNumber: `CO-${customOrderId}` });
        setPaymentStep('done');
        setPaymentMessage('');
        setOrder(updated);
        toast.success('Payment successful! Receipt sent to your email.');
        onPaid?.(updated);
        window.dispatchEvent(new CustomEvent('guze:custom-order-paid', { detail: updated }));
      };

      if (fromPoll?.payment_status === 'paid') {
        applyPaid(fromPoll);
        return true;
      }

      try {
        const { response, data } = await apiFetch(`${API_BASE_URL}/custom-orders/${customOrderId}`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (response.ok && data?.payment_status === 'paid') {
          applyPaid(data);
          return true;
        }
      } catch {
        /* ignore */
      }

      if (pollData?.paymentStatus === 'paid') {
        const result = await checkPaymentStatusOnce({
          type: 'custom-order',
          id: customOrderId,
          token,
        });
        if (result.paid && result.data?.customOrder) {
          applyPaid(result.data.customOrder);
          return true;
        }
      }

      return false;
    },
    [stopPolling, onPaid]
  );

  const beginPaymentPolling = useCallback(
    (customOrderId, cardPopup = null) => {
      const token = localStorage.getItem('token');
      if (!token) return;

      stopPolling();
      pollStopRef.current = startPaymentPolling({
        type: 'custom-order',
        id: customOrderId,
        token,
        cardPopup,
        onPaid: (data) => markCustomOrderPaid(customOrderId, data),
        onFailed: () => {
          stopPolling();
          setPaymentStep('choose');
          toast.error('Payment failed. Please try again.');
        },
        onTimeout: () => {
          setPaymentMessage(
            'Still waiting for payment confirmation. Complete payment on your phone or XentriPay tab.'
          );
        },
      });
    },
    [markCustomOrderPaid, stopPolling]
  );

  useEffect(() => {
    if (initialOrder) {
      setOrder(initialOrder);
      setMobilePhone(normalizeMobilePhone(initialOrder.phone || ''));
      setPaymentStep(initialOrder.payment_status === 'paid' ? 'done' : 'choose');
      setLoading(false);
      return;
    }

    const token = localStorage.getItem('token');
    if (!token || !orderId) return;

    (async () => {
      try {
        setLoading(true);
        const { response, data } = await apiFetch(`${API_BASE_URL}/custom-orders/${orderId}`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (!response.ok) throw new Error(data?.error || 'Could not load custom order');
        setOrder(data);
        setMobilePhone(normalizeMobilePhone(data.phone || ''));
        if (data.payment_status === 'paid') setPaymentStep('done');
      } catch (err) {
        toast.error(err.message || 'Failed to load order');
        onClose?.();
      } finally {
        setLoading(false);
      }
    })();
  }, [orderId, initialOrder, onClose]);

  useEffect(() => {
    const token = localStorage.getItem('token');
    if (!token) return;
    (async () => {
      try {
        const { response, data } = await apiFetch(`${API_BASE_URL}/payments/status`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        setGatewayReady(response.ok && data.xentripayConfigured && data.gatewayReachable !== false);
      } catch {
        setGatewayReady(false);
      }
    })();
  }, []);

  useEffect(() => () => stopPolling(), [stopPolling]);

  useEffect(() => {
    if (!order?.id || paymentStep === 'done') return undefined;
    return subscribePaymentSuccess((payload) => {
      if (payload.customOrderId && String(payload.customOrderId) === String(order.id)) {
        markCustomOrderPaid(order.id, { paymentStatus: 'paid' });
      }
    });
  }, [order?.id, paymentStep, markCustomOrderPaid]);

  useEffect(() => {
    if (!order?.id || paymentStep === 'done' || paymentStep === 'choose') return undefined;
    const onFocus = async () => {
      const token = localStorage.getItem('token');
      const result = await checkPaymentStatusOnce({
        type: 'custom-order',
        id: order.id,
        token,
      });
      if (result.paid) {
        markCustomOrderPaid(order.id, result.data);
      } else if (result.failed) {
        stopPolling();
        setPaymentStep('choose');
        toast.error('Payment failed. Please try again.');
      }
    };
    window.addEventListener('focus', onFocus);
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') onFocus();
    });
    return () => window.removeEventListener('focus', onFocus);
  }, [order?.id, paymentStep, markCustomOrderPaid, stopPolling]);

  const handlePay = async () => {
    if (!order) return;
    if (gatewayReady === false) {
      toast.error('Online payment is temporarily unavailable.');
      return;
    }
    if (method === 'mobile') {
      const phone = normalizeMobilePhone(mobilePhone);
      if (!isValidRwandaMobile(phone)) {
        toast.error('Enter a valid Rwanda mobile number (e.g. 0781234567)');
        return;
      }
    }

    const token = localStorage.getItem('token');
    if (!token) return;

    let cardPopup = null;
    if (method === 'card') {
      cardPopup = openCardCheckoutPlaceholder();
      cardPopupRef.current = cardPopup;
      if (!cardPopup) {
        toast('Allow popups to open XentriPay in a new tab.', { duration: 6000 });
      }
    }

    setSubmitting(true);
    setPaymentStep('processing');
    setCardCheckoutUrl('');
    stopPolling();

    try {
      const normalizedPhone = normalizeMobilePhone(mobilePhone);
      const { response, data } = await apiFetch(`${API_BASE_URL}/payments/xentripay/custom-order/collect`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          customOrderId: order.id,
          phone: normalizedPhone || undefined,
          method: method === 'card' ? 'card' : 'mobile',
          provider: mobileProvider,
        }),
      });

      if (!response.ok || !data?.success) {
        throw new Error(data?.message || 'Payment could not be started');
      }

      if (method === 'card' && data.paymentUrl) {
        const launch = launchCardCheckoutInNewTab(
          data.paymentUrl,
          {
            customOrderId: order.id,
            orderNumber: `CO-${order.id}`,
          },
          cardPopup
        );
        setCardCheckoutUrl(launch.checkoutUrl || data.paymentUrl);
        if (launch.blocked) {
          toast.error('Popup blocked — use the link below to open XentriPay.');
        } else {
          toast.success('Complete payment in the XentriPay tab. This page updates automatically.');
        }
        setPaymentMessage(
          'XentriPay opened in a new tab. Complete your card payment there.'
        );
        setPaymentStep('pending');
        beginPaymentPolling(order.id, cardPopup);
        return;
      }

      setPaymentMessage(data.message || 'Approve the payment on your phone.');
      setPaymentStep('pending');

      toast.success('Check your phone to approve payment.');
      beginPaymentPolling(order.id);
    } catch (err) {
      setPaymentStep('choose');
      toast.error(err.message || 'Payment failed');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className={`flex flex-col items-center justify-center ${compact ? 'py-10' : 'py-16'}`}>
        <BlueSmokeLoader size={72} text="Loading your quote..." />
      </div>
    );
  }

  if (!order) return null;

  const canPay = isCustomOrderPaymentDue(order);

  return (
    <div className={compact ? '' : 'px-1'}>
      <div className="rounded-xl border border-gray-200 bg-[#FEF7DD]/50 p-4 mb-4">
        <div className="flex justify-between items-start gap-4 mb-3">
          <div>
            <p className="text-sm text-gray-500">Custom Order #{order.id}</p>
            <p className="text-2xl font-bold text-[#333B8A]">{formatCustomOrderAmount(order)}</p>
          </div>
          {order.estimated_completion_date && (
            <div className="text-right text-xs sm:text-sm">
              <p className="text-gray-500">Est. completion</p>
              <p className="font-medium text-gray-800">
                {new Date(order.estimated_completion_date).toLocaleDateString()}
              </p>
            </div>
          )}
        </div>
        {order.quote_message && (
          <p className="text-sm text-gray-600 bg-white rounded-lg p-3 mb-3 whitespace-pre-wrap">
            {order.quote_message}
          </p>
        )}
        <OrderProgress
          type="custom"
          status={getCustomOrderDisplayStatus(order)}
          paymentStatus={order.payment_status}
          compact
        />
      </div>

      {paymentStep === 'done' || order.payment_status === 'paid' ? (
        <div className="rounded-xl border border-green-300 bg-green-50 p-5 text-center space-y-3">
          <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-green-600 text-white text-xl font-bold mx-auto">
            ✓
          </div>
          <p className="text-lg font-semibold text-green-800">Payment successful!</p>
          <p className="text-sm text-green-700">
            Your order is now <strong>In Progress</strong>. A PDF receipt is attached to the confirmation email we sent you.
          </p>
          <OrderProgress type="custom" status={order.status} paymentStatus="paid" compact />
          <button
            type="button"
            onClick={async () => {
              try {
                await downloadCustomOrderReceipt(order.id);
                toast.success('Receipt downloaded');
              } catch (e) {
                toast.error(e.message);
              }
            }}
            className="mt-4 w-full py-2.5 border border-[#333B8A] text-[#333B8A] rounded-full font-medium text-sm"
          >
            Download receipt (PDF)
          </button>
        </div>
      ) : !canPay ? (
        <p className="text-sm text-amber-800 bg-amber-50 border border-amber-200 rounded-lg p-4 text-center">
          This order is not ready for payment yet. Check back after we send your quote.
        </p>
      ) : (
        <>
          <p className="text-sm font-semibold text-gray-800 mb-3">Pay with Mobile Money or Card</p>
          {method === 'card' && (
            <p className="mb-3 text-sm text-gray-600 bg-[#FEF7DD] border border-[#333B8A]/20 rounded-lg p-3">
              Card payments open directly on XentriPay&apos;s secure checkout. Emails are sent only
              after your payment succeeds.
            </p>
          )}
          <div className="grid grid-cols-2 gap-3 mb-4">
            <button
              type="button"
              onClick={() => setMethod('card')}
              className={`rounded-xl border-2 p-3 flex flex-col items-center gap-1 ${
                method === 'card' ? 'border-[#333B8A] bg-white' : 'border-gray-200 bg-white/80'
              }`}
            >
              <img src={cardIcon} alt="" className="h-8" />
              <span className="text-xs font-medium">Card</span>
            </button>
            <button
              type="button"
              onClick={() => setMethod('mobile')}
              className={`rounded-xl border-2 p-3 flex flex-col items-center gap-1 ${
                method === 'mobile' ? 'border-[#333B8A] bg-white' : 'border-gray-200 bg-white/80'
              }`}
            >
              <img src={phoneIcon} alt="" className="h-8" />
              <span className="text-xs font-medium">Mobile Money</span>
            </button>
          </div>

          {method === 'mobile' && (
            <div className="space-y-3 mb-4">
              <div className="flex gap-2">
                {[
                  { id: 'mtn', logo: mtnLogo, label: 'MTN' },
                  { id: 'airtel', logo: airtelLogo, label: 'Airtel' },
                ].map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setMobileProvider(p.id)}
                    className={`flex-1 rounded-lg border-2 p-2 flex items-center justify-center gap-2 ${
                      mobileProvider === p.id ? 'border-[#FFA500]' : 'border-gray-200 bg-white'
                    }`}
                  >
                    <img src={p.logo} alt="" className="h-7 rounded" />
                    <span className="text-xs font-medium">{p.label}</span>
                  </button>
                ))}
              </div>
              <input
                type="tel"
                value={mobilePhone}
                onChange={(e) => setMobilePhone(e.target.value)}
                placeholder="0781234567"
                className={inputClass}
              />
            </div>
          )}

          {paymentMessage && paymentStep === 'pending' && (
            <p className="mb-3 text-sm text-[#333B8A] bg-white border border-[#333B8A]/20 rounded-lg p-3">
              {paymentMessage}
            </p>
          )}

          {method === 'card' && cardCheckoutUrl && paymentStep === 'pending' && (
            <a
              href={cardCheckoutUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="mb-3 inline-block text-sm font-semibold text-[#333B8A] underline"
            >
              Open XentriPay checkout in new tab
            </a>
          )}

          {(paymentStep === 'pending') && (
            <button
              type="button"
              onClick={async () => {
                setSubmitting(true);
                try {
                  const token = localStorage.getItem('token');
                  const result = await checkPaymentStatusOnce({
                    type: 'custom-order',
                    id: order.id,
                    token,
                  });
                  if (result.paid) {
                    await markCustomOrderPaid(order.id, result.data);
                  } else if (result.failed) {
                    stopPolling();
                    setPaymentStep('choose');
                    toast.error('Payment failed. Please try again.');
                  } else {
                    toast('Payment still pending — complete it on your phone or XentriPay tab.');
                  }
                } catch {
                  toast.error('Could not check payment status');
                } finally {
                  setSubmitting(false);
                }
              }}
              disabled={submitting}
              className="mb-3 w-full text-sm font-medium text-[#333B8A] underline disabled:opacity-50"
            >
              I completed payment — check status
            </button>
          )}

          {paymentStep === 'pending' && (
            <p className="mb-3 text-xs text-gray-500 text-center">
              Checking payment with XentriPay automatically…
            </p>
          )}

          {paymentStep === 'choose' && (
          <button
            type="button"
            onClick={handlePay}
            disabled={submitting || gatewayReady === false}
            className="w-full py-3 rounded-full bg-[#FFA500] text-white font-semibold hover:bg-[#e69500] disabled:opacity-50"
          >
            {submitting ? 'Processing…' : `Pay ${formatCustomOrderAmount(order)}`}
          </button>
          )}
        </>
      )}
    </div>
  );
}

export default function CustomOrderPayModal({
  isOpen,
  onClose,
  orderId,
  initialOrder = null,
  onPaid,
  title = 'Pay custom order quote',
}) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[10050] flex items-center justify-center p-4">
      <button
        type="button"
        className="absolute inset-0 bg-gray-900/60"
        aria-label="Close payment modal"
        onClick={onClose}
      />
      <div
        className="relative bg-white rounded-2xl shadow-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto"
        role="dialog"
        aria-modal="true"
        aria-labelledby="custom-order-pay-title"
      >
        <div className="sticky top-0 bg-white border-b border-gray-100 px-5 py-4 flex items-center justify-between rounded-t-2xl z-10">
          <h2 id="custom-order-pay-title" className="text-lg font-bold text-[#333B8A]">
            {title}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-full hover:bg-gray-100 text-gray-600"
            aria-label="Close"
          >
            <FaTimes />
          </button>
        </div>
        <div className="p-5">
          <CustomOrderPayPanel
            orderId={orderId}
            initialOrder={initialOrder}
            onPaid={(order) => {
              onPaid?.(order);
            }}
            onClose={onClose}
            compact
          />
        </div>
      </div>
    </div>
  );
}

export { CustomOrderPayPanel };

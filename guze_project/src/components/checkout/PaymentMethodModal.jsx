import { useState, useEffect } from 'react';
import { toast } from 'react-hot-toast';
import guzeLogo from '~assets/img/img-guze-menu-logo.png';
import cardIcon from '~assets/pay/Card.png';
import phoneIcon from '~assets/pay/phone.png';
import visaLogo from '~assets/pay/visa.png';
import mastercardLogo from '~assets/pay/mastercard.png';
import mtnLogo from '~assets/pay/momo.jpg';
import airtelLogo from '~assets/pay/airtel.png';
import { formatFrw } from '~components/CurrencySelector';
import { openTouchPayWeb } from '~utils/touchPayWeb';
import { API_BASE_URL } from '~config/api';
import { apiFetch } from '~utils/apiClient';

const STORE_ORANGE = '#FFA500';

const inputClass =
  'w-full rounded-lg border border-black bg-[#FEF7DD] px-3 py-2.5 text-sm text-gray-900 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-[#3F4491]/20';

const normalizeFormData = (formData) => {
  const country =
    typeof formData?.country === 'object'
      ? formData.country?.name || ''
      : formData?.country || '';
  return {
    ...formData,
    country: String(country).trim(),
  };
};

/** Rwanda MoMo: store 07xxxxxxxx for the API. */
const normalizeMobilePhone = (raw) => {
  const digits = String(raw || '').replace(/\D/g, '');
  if (!digits) return '';
  if (digits.startsWith('250') && digits.length >= 12) return `0${digits.slice(3)}`;
  if (digits.startsWith('25') && digits.length >= 11) return `0${digits.slice(2)}`;
  if (digits.startsWith('7') && digits.length === 9) return `0${digits}`;
  if (digits.startsWith('07')) return digits;
  return digits;
};

const PaymentMethodModal = ({
  isOpen,
  onClose,
  onSuccess,
  formData,
  cartData,
  selectedCurrency,
  convertedTotal,
  totalAfterDiscount,
  embedded = false,
}) => {
  const [method, setMethod] = useState('card');
  const [cardProvider, setCardProvider] = useState('visa');
  const [mobileProvider, setMobileProvider] = useState('mtn');
  const [mobilePhone, setMobilePhone] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [paymentPendingMessage, setPaymentPendingMessage] = useState('');
  const [touchPayReady, setTouchPayReady] = useState(null);
  const [paymentStep, setPaymentStep] = useState('choose');

  useEffect(() => {
    if (!isOpen) return;
    setMethod('card');
    setCardProvider('visa');
    setMobileProvider('mtn');
    setMobilePhone(formData?.phone || '');
    setSubmitting(false);
    setPaymentPendingMessage('');
    setPaymentStep('choose');
    setTouchPayReady(null);
  }, [isOpen, formData?.phone]);

  useEffect(() => {
    if (!isOpen) return;
    const token = localStorage.getItem('token');
    if (!token) {
      setTouchPayReady(false);
      return;
    }
    (async () => {
      try {
        const { response, data } = await apiFetch(`${API_BASE_URL}/payments/touchpay/status`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        const configured = response.ok && data.touchpayConfigured === true;
        const reachable = data.gatewayReachable !== false;
        setTouchPayReady(configured && reachable);
        if (configured && !reachable) {
          setPaymentPendingMessage(
            'TouchPay credentials are set but the server cannot reach apidist.gutouch.net. Ask your host to allow outbound HTTPS or whitelist your server IP with TouchPay.'
          );
        }
      } catch {
        setTouchPayReady(false);
      }
    })();
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen || embedded) return;
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [isOpen, onClose, embedded]);

  if (!isOpen) return null;

  const items = cartData?.items || [];
  const displayTotal =
    selectedCurrency !== 'RWF' && convertedTotal
      ? convertedTotal
      : formatFrw(totalAfterDiscount ?? cartData?.total ?? 0);

  const countryLabel =
    typeof formData?.country === 'object'
      ? formData?.country?.name
      : formData?.country;

  const paidViaLabel = method === 'card' ? 'card' : 'mobile';

  const validate = () => {
    if (touchPayReady === false) {
      return 'Online payment is temporarily unavailable. Please try again later or contact support.';
    }
    if (method === 'mobile') {
      const phone = normalizeMobilePhone(mobilePhone);
      if (!phone) return 'Enter your MTN or Airtel number (e.g. 0781234567)';
      if (phone.replace(/\D/g, '').length < 10) return 'Enter a valid Rwanda mobile number';
    }
    return null;
  };

  const createPendingOrder = async (token, preparedForm) => {
    const { response, data } = await apiFetch(`${API_BASE_URL}/orders`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        paymentMethod: method,
        formData: preparedForm,
        cartData,
        fromCart: true,
        selectedCurrency,
      }),
    });
    if (!response.ok || !data?.success) {
      throw new Error(data?.message || data?.error || 'Failed to create order');
    }
    return data.order;
  };

  const handlePay = async () => {
    const validationError = validate();
    if (validationError) {
      toast.error(validationError, { position: 'bottom-center' });
      return;
    }

    const token = localStorage.getItem('token');
    if (!token) {
      toast.error('Please log in to complete payment', { position: 'bottom-center' });
      return;
    }

    const preparedForm = normalizeFormData(formData);
    const phoneForOrder = normalizeMobilePhone(mobilePhone);
    if (method === 'mobile' && phoneForOrder) {
      preparedForm.phone = phoneForOrder;
    }

    setSubmitting(true);
    setPaymentPendingMessage('');
    setPaymentStep('processing');
    try {
      const order = await createPendingOrder(token, preparedForm);

      if (method === 'mobile') {
        const { response: payRes, data: payData } = await apiFetch(
          `${API_BASE_URL}/payments/touchpay/payin`,
          {
            method: 'POST',
            headers: {
              Authorization: `Bearer ${token}`,
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              orderId: order.id,
              phone: phoneForOrder,
              provider: mobileProvider,
            }),
          }
        );

        if (!payRes.ok || !payData?.success) {
          const detail =
            payData?.details?.message ||
            payData?.details?.error ||
            payData?.detail ||
            (typeof payData?.details === 'string' ? payData.details : '');
          const msg =
            payRes.status === 503
              ? payData?.message ||
                'Mobile payments are unavailable from the server. Contact support.'
              : payRes.status === 504
                ? 'Payment gateway timed out. Try again or use card payment.'
                : payData?.message || 'Mobile payment could not be started';
          throw new Error([msg, detail].filter(Boolean).join(' — '));
        }

        if (payData.paymentStatus === 'paid') {
          setPaymentStep('done');
          toast.success('Payment completed! Check your email for confirmation.', {
            position: 'bottom-center',
          });
          onSuccess?.({
            orderId: order.id,
            orderNumber: order.orderNumber,
            paymentMethod: `${mobileProvider.toUpperCase()} Mobile Money`,
            paymentStatus: 'paid',
          });
        } else {
          const msg = `Approve the payment on your ${mobileProvider === 'airtel' ? 'Airtel' : 'MTN'} phone. Order ${order.orderNumber}.`;
          setPaymentStep('pending');
          setPaymentPendingMessage(msg);
          toast.success('Check your phone to approve the payment.', {
            position: 'bottom-center',
            duration: 6000,
          });
          onSuccess?.({
            orderId: order.id,
            orderNumber: order.orderNumber,
            paymentMethod: `${mobileProvider.toUpperCase()} Mobile Money`,
            paymentStatus: 'pending',
          });
        }
        return;
      }

      const { response: configRes, data: configData } = await apiFetch(
        `${API_BASE_URL}/payments/touchpay/web-config/${order.id}`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      if (!configRes.ok || !configData?.success) {
        throw new Error(configData?.message || 'Card payment is not available');
      }

      await openTouchPayWeb({
        config: configData.config,
        order: configData.order,
      });

      setPaymentStep('pending');
      setPaymentPendingMessage(
        `Complete card payment in the TouchPay window. Order ${order.orderNumber}.`
      );
      toast.success('Secure payment window opened — finish payment there.', {
        position: 'bottom-center',
        duration: 5000,
      });
      onSuccess?.({
        orderId: order.id,
        orderNumber: order.orderNumber,
        paymentMethod: `${cardProvider === 'mastercard' ? 'Mastercard' : 'Visa'} card`,
        paymentStatus: 'pending',
      });
    } catch (err) {
      setPaymentStep('choose');
      toast.error(err.message || 'Payment failed. Please try again.', {
        position: 'bottom-center',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const content = (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-[1.15fr_0.85fr] lg:gap-6">
      <div className="rounded-2xl bg-white p-5 shadow-lg sm:p-6 md:p-8">
        {touchPayReady === false && (
          <div className="mb-4 rounded-lg border border-amber-400 bg-amber-50 px-3 py-2 text-sm text-amber-900">
            Payment gateway is not configured on the server. Orders cannot be paid online until
            TouchPay is enabled.
          </div>
        )}

        <div className="mb-4 flex items-center justify-between gap-3">
          <h2
            id="payment-method-title"
            className="text-lg font-bold text-black sm:text-xl"
          >
            {paymentStep === 'processing'
              ? 'Processing payment…'
              : paymentStep === 'pending'
                ? 'Complete payment'
                : paymentStep === 'done'
                  ? 'Payment successful'
                  : 'Choose your payment method'}
          </h2>
          {embedded && (
            <button
              type="button"
              onClick={onClose}
              className="shrink-0 text-sm font-medium text-[#3F4491] underline hover:opacity-80"
            >
              Back
            </button>
          )}
        </div>

        <div className="mb-6 flex border-b border-gray-200">
          <button
            type="button"
            onClick={() => setMethod('card')}
            className={`flex flex-1 items-center justify-center gap-2 border-b-2 pb-3 text-sm font-semibold transition-colors sm:text-base ${
              method === 'card'
                ? 'border-[#3F4491] text-[#3F4491]'
                : 'border-transparent text-gray-400'
            }`}
          >
            <img src={cardIcon} alt="" className="h-5 w-5 object-contain" />
            Card
          </button>
          <button
            type="button"
            onClick={() => setMethod('mobile')}
            className={`flex flex-1 items-center justify-center gap-2 border-b-2 pb-3 text-sm font-semibold transition-colors sm:text-base ${
              method === 'mobile'
                ? 'border-[#3F4491] text-[#3F4491]'
                : 'border-transparent text-gray-400'
            }`}
          >
            <img src={phoneIcon} alt="" className="h-5 w-5 object-contain" />
            Mobile
          </button>
        </div>

        {method === 'card' ? (
          <>
            <p className="mb-4 rounded-lg border border-[#3F4491]/20 bg-[#FEF7DD] px-3 py-2 text-sm text-[#3F4491]">
              Card details are entered in the secure TouchPay popup after you tap PAY NOW. We do
              not store your card number on this site.
            </p>
            <div className="mb-6 flex flex-wrap gap-4">
              <button
                type="button"
                onClick={() => setCardProvider('visa')}
                className={`flex h-20 w-28 items-center justify-center rounded-xl border bg-white p-3 shadow-sm transition-all sm:h-24 sm:w-32 ${
                  cardProvider === 'visa'
                    ? 'border-[#3F4491] ring-2 ring-[#3F4491]/30'
                    : 'border-gray-200'
                }`}
              >
                <img src={visaLogo} alt="Visa" className="max-h-full max-w-full object-contain" />
              </button>
              <button
                type="button"
                onClick={() => setCardProvider('mastercard')}
                className={`flex h-20 w-28 items-center justify-center rounded-xl border bg-white p-3 shadow-sm transition-all sm:h-24 sm:w-32 ${
                  cardProvider === 'mastercard'
                    ? 'border-[#3F4491] ring-2 ring-[#3F4491]/30'
                    : 'border-gray-200'
                }`}
              >
                <img
                  src={mastercardLogo}
                  alt="Mastercard"
                  className="max-h-full max-w-full object-contain"
                />
              </button>
            </div>

            <p className="text-sm text-gray-600">
              Selected:{' '}
              <span className="font-semibold text-black">
                {cardProvider === 'mastercard' ? 'Mastercard' : 'Visa'}
              </span>
              {' · '}
              Total charged: <span className="font-semibold">{displayTotal}</span>
            </p>
          </>
        ) : (
          <>
            <div className="mb-6 flex flex-wrap gap-4">
              <button
                type="button"
                onClick={() => setMobileProvider('mtn')}
                className={`flex h-24 w-28 items-center justify-center overflow-hidden rounded-xl border bg-white p-2 shadow-sm transition-all sm:h-28 sm:w-32 ${
                  mobileProvider === 'mtn'
                    ? 'border-[#3F4491] ring-2 ring-[#3F4491]/30'
                    : 'border-gray-200'
                }`}
              >
                <img src={mtnLogo} alt="MTN Mobile Money" className="h-full w-full object-contain" />
              </button>
              <button
                type="button"
                onClick={() => setMobileProvider('airtel')}
                className={`flex h-24 w-28 items-center justify-center rounded-xl border bg-white p-3 shadow-sm transition-all sm:h-28 sm:w-32 ${
                  mobileProvider === 'airtel'
                    ? 'border-[#3F4491] ring-2 ring-[#3F4491]/30'
                    : 'border-gray-200'
                }`}
              >
                <img src={airtelLogo} alt="Airtel Money" className="max-h-full max-w-full object-contain" />
              </button>
            </div>

            <p className="mb-2 text-sm font-bold text-black sm:text-base">
              Enter phone number for payment here:
            </p>
            <div className="mb-4 flex items-center gap-2">
              <span className="shrink-0 text-sm font-medium text-gray-700">+250</span>
              <input
                type="tel"
                placeholder="Phone*"
                value={mobilePhone}
                onChange={(e) => setMobilePhone(e.target.value)}
                className={inputClass}
              />
            </div>
            <p className="text-sm font-bold text-black sm:text-base">
              Total: {displayTotal}
            </p>
          </>
        )}

            {paymentPendingMessage && (
              <p className="mt-4 rounded-lg border border-[#3F4491]/30 bg-[#FEF7DD] px-3 py-2 text-sm text-[#3F4491]">
                {paymentPendingMessage}
              </p>
            )}

            {paymentStep !== 'done' && (
              <button
                type="button"
                onClick={handlePay}
                disabled={submitting || touchPayReady === false}
                className="mt-6 w-full max-w-xs rounded-full py-3 text-sm font-bold uppercase tracking-wide text-white shadow-md transition-all hover:opacity-90 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60 sm:py-3.5 sm:text-base"
                style={{ backgroundColor: STORE_ORANGE }}
              >
                {submitting
                  ? 'Processing…'
                  : method === 'card'
                    ? 'OPEN SECURE PAYMENT'
                    : 'PAY WITH MOBILE MONEY'}
              </button>
            )}
          </div>

      <div className="rounded-2xl border-2 border-[#3F4491]/40 bg-white p-5 shadow-lg sm:p-6">
        <img src={guzeLogo} alt="Guze" className="mb-5 h-12 object-contain" />

        <div className="mb-4 space-y-1 text-sm text-gray-800">
          <p className="font-bold text-black">Receipt to</p>
          <p>
            {formData?.firstName} {formData?.lastName}
          </p>
          <p>{formData?.email}</p>
          <p>{formData?.phone || mobilePhone || '—'}</p>
        </div>

        <div className="mb-4 space-y-2 text-sm text-gray-800">
          <p className="font-bold text-black">Items</p>
          {items.length > 0 ? (
            items.map((item) => (
              <p key={item.id ?? item.name}>{item.name || item.product_name}</p>
            ))
          ) : (
            <p>—</p>
          )}
        </div>

        <div className="mb-4 space-y-1 text-sm text-gray-800">
          <p className="font-bold text-black">Address</p>
          <p>{formData?.address}</p>
          <p>{[formData?.city, formData?.state].filter(Boolean).join(', ')}</p>
          <p>{countryLabel}</p>
          <p>{formData?.postalCode}</p>
        </div>

        <div className="mb-4 flex items-center justify-between rounded-lg bg-[#FEF7DD] px-3 py-3">
          <span className="text-base font-extrabold text-black">TOTAL</span>
          <span className="text-base font-extrabold text-black">{displayTotal}</span>
        </div>

        <p className="text-center text-xs text-gray-500">Paid via {paidViaLabel}</p>
        <p className="mt-3 border border-dashed border-gray-300 px-2 py-3 text-center text-xs font-semibold uppercase tracking-wide text-gray-500">
          Thank you for shopping with us!
        </p>
      </div>
    </div>
  );

  if (embedded) {
    return content;
  }

  return (
    <div
      className="fixed inset-0 z-[100] flex items-start justify-center overflow-y-auto bg-black/45 px-3 py-6 sm:px-6 sm:py-10"
      role="dialog"
      aria-modal="true"
      aria-labelledby="payment-method-title"
      onClick={onClose}
    >
      <div className="my-auto w-full max-w-5xl" onClick={(e) => e.stopPropagation()}>
        {content}
        <button
          type="button"
          onClick={onClose}
          className="mt-4 w-full text-center text-sm text-white/90 underline hover:text-white"
        >
          Close
        </button>
      </div>
    </div>
  );
};

export default PaymentMethodModal;

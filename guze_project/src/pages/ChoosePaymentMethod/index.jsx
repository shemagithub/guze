import { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { FaArrowLeft } from 'react-icons/fa';
import { toast } from 'react-hot-toast';
import guzeLogo from '~assets/img/img-guze-menu-logo.png';
import cardIcon from '~assets/pay/Card.png';
import phoneIcon from '~assets/pay/phone.png';
import visaLogo from '~assets/pay/visa.png';
import mastercardLogo from '~assets/pay/mastercard.png';
import mtnLogo from '~assets/pay/momo.jpg';
import airtelLogo from '~assets/pay/airtel.png';
import LoadingScreen from '~components/LoadingScreen';
import { formatFrw } from '~components/CurrencySelector';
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
  AUTO_CONTINUE_MS,
} from '~utils/paymentCheckout';

const STORE_ORANGE = '#FFA500';

const inputClass =
  'w-full rounded-lg border border-black bg-[#FEF7DD] px-3 py-2.5 text-sm text-gray-900 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-[#3F4491]/20';

const ChoosePaymentMethod = () => {
  const location = useLocation();
  const navigate = useNavigate();

  const formData = location.state?.formData;
  const cartData = location.state?.cartData;
  const selectedCurrency = location.state?.selectedCurrency || 'RWF';
  const convertedTotal = location.state?.convertedTotal || '';
  const totalAfterDiscount = location.state?.totalAfterDiscount;
  const grandTotal = location.state?.grandTotal;
  const deliveryFee = Number(cartData?.shipping || 0);
  const orderTotal = grandTotal ?? ((Number(totalAfterDiscount ?? cartData?.total ?? 0)) + deliveryFee);

  const [method, setMethod] = useState('card');
  const [cardProvider, setCardProvider] = useState('visa');
  const [mobileProvider, setMobileProvider] = useState('mtn');
  const [mobilePhone, setMobilePhone] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [paymentPendingMessage, setPaymentPendingMessage] = useState('');
  const [gatewayReady, setGatewayReady] = useState(null);
  const [paymentStep, setPaymentStep] = useState('choose');
  const [activeOrderId, setActiveOrderId] = useState(null);
  const [orderSuccess, setOrderSuccess] = useState(null);
  const [cardCheckoutUrl, setCardCheckoutUrl] = useState('');
  const [autoContinueIn, setAutoContinueIn] = useState(null);
  const pollStopRef = useRef(null);
  const cardCheckoutPopupRef = useRef(null);
  const autoContinueTimerRef = useRef(null);

  const normalizeFormData = (rawFormData) => {
    const country =
      typeof rawFormData?.country === 'object'
        ? rawFormData.country?.name || ''
        : rawFormData?.country || '';
    return {
      ...rawFormData,
      country: String(country).trim(),
    };
  };

  const checkoutState = useMemo(
    () => ({
      formData,
      cartData,
      selectedCurrency,
      convertedTotal,
      totalAfterDiscount,
      grandTotal: orderTotal,
      deliveryFee,
      source: location.state?.source,
      product: location.state?.product,
      fromCart: location.state?.fromCart,
    }),
    [formData, cartData, selectedCurrency, convertedTotal, totalAfterDiscount, orderTotal, deliveryFee, location.state]
  );

  const stopPolling = useCallback(() => {
    if (pollStopRef.current) {
      pollStopRef.current();
      pollStopRef.current = null;
    }
  }, []);

  const clearAutoContinue = useCallback(() => {
    if (autoContinueTimerRef.current) {
      clearInterval(autoContinueTimerRef.current);
      autoContinueTimerRef.current = null;
    }
    setAutoContinueIn(null);
  }, []);

  const scheduleAutoContinue = useCallback(
    (orderId) => {
      clearAutoContinue();
      const seconds = Math.ceil(AUTO_CONTINUE_MS / 1000);
      setAutoContinueIn(seconds);

      autoContinueTimerRef.current = setInterval(() => {
        setAutoContinueIn((prev) => {
          if (prev === null || prev <= 1) {
            clearAutoContinue();
            navigate(`/orders/${orderId}`, { replace: true });
            return null;
          }
          return prev - 1;
        });
      }, 1000);
    },
    [clearAutoContinue, navigate]
  );

  const markPaymentPaid = useCallback(
    (orderId, orderNumber, paymentMethodLabel) => {
      stopPolling();
      closeCardCheckoutWindow(cardCheckoutPopupRef.current);
      cardCheckoutPopupRef.current = null;
      notifyPaymentSuccess({ orderId, orderNumber });
      setPaymentStep('done');
      setPaymentPendingMessage('');
      setOrderSuccess({
        orderId,
        orderNumber,
        paymentMethod: paymentMethodLabel,
        paymentStatus: 'paid',
      });
      toast.success('Payment successful! Your order is confirmed.', {
        position: 'bottom-center',
        duration: 8000,
      });
      scheduleAutoContinue(orderId);
    },
    [stopPolling, scheduleAutoContinue]
  );

  const beginPaymentPolling = useCallback(
    (orderId, orderNumber, paymentMethodLabel, cardPopup = null) => {
      const token = localStorage.getItem('token');
      if (!token) return;

      stopPolling();
      pollStopRef.current = startPaymentPolling({
        type: 'order',
        id: orderId,
        token,
        cardPopup,
        onPaid: () => markPaymentPaid(orderId, orderNumber, paymentMethodLabel),
        onFailed: () => {
          stopPolling();
          setPaymentStep('choose');
          toast.error('Payment failed. Please try again.', { position: 'bottom-center' });
        },
        onTimeout: () => {
          setPaymentPendingMessage(
            'Still waiting for payment confirmation. Complete payment on your phone or XentriPay tab — we will keep checking when you return.'
          );
        },
      });
    },
    [markPaymentPaid, stopPolling]
  );

  useEffect(() => {
    const token = localStorage.getItem('token');
    if (!token) {
      navigate('/login', { state: { from: '/choose-payment-method', ...checkoutState } });
      return;
    }
    if (!formData || !cartData) {
      navigate('/checkout', { replace: true });
      return;
    }
    setMobilePhone(normalizeMobilePhone(formData?.phone || ''));
  }, [formData, cartData, checkoutState, navigate]);

  useEffect(() => {
    const token = localStorage.getItem('token');
    if (!token) {
      setGatewayReady(false);
      return;
    }
    (async () => {
      try {
        const { response, data } = await apiFetch(`${API_BASE_URL}/payments/status`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        const configured = response.ok && data.xentripayConfigured === true;
        const reachable = data.gatewayReachable !== false;
        setGatewayReady(configured && reachable);
        if (configured && !reachable) {
          setPaymentPendingMessage(
            'Payment credentials are set but the server cannot reach the payment gateway. Contact support.'
          );
        }
      } catch {
        setGatewayReady(false);
      }
    })();
  }, []);

  useEffect(() => () => {
    stopPolling();
    clearAutoContinue();
  }, [stopPolling, clearAutoContinue]);

  useEffect(() => {
    if (!activeOrderId || paymentStep === 'done') return undefined;

    return subscribePaymentSuccess((payload) => {
      if (payload.orderId && String(payload.orderId) === String(activeOrderId)) {
        markPaymentPaid(
          activeOrderId,
          orderSuccess?.orderNumber || payload.orderNumber,
          orderSuccess?.paymentMethod || 'card'
        );
      }
    });
  }, [activeOrderId, paymentStep, orderSuccess, markPaymentPaid]);

  useEffect(() => {
    if (!activeOrderId || paymentStep === 'done' || paymentStep === 'choose') return undefined;

    const onFocus = async () => {
      const token = localStorage.getItem('token');
      if (!token) return;
      const result = await checkPaymentStatusOnce({
        type: 'order',
        id: activeOrderId,
        token,
      });
      if (result.paid) {
        markPaymentPaid(
          activeOrderId,
          orderSuccess?.orderNumber,
          orderSuccess?.paymentMethod || 'card'
        );
      } else if (result.failed) {
        stopPolling();
        setPaymentStep('choose');
        toast.error('Payment failed. Please try again.', { position: 'bottom-center' });
      }
    };

    window.addEventListener('focus', onFocus);
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') onFocus();
    });
    return () => {
      window.removeEventListener('focus', onFocus);
    };
  }, [activeOrderId, paymentStep, orderSuccess, markPaymentPaid, stopPolling]);

  if (!formData || !cartData) {
    return <LoadingScreen fullScreen text="Loading payment options..." bgClassName="bg-[#FEF7DD]" />;
  }

  const items = cartData?.items || [];
  const displayTotal =
    selectedCurrency !== 'RWF' && convertedTotal
      ? convertedTotal
      : formatFrw(orderTotal);

  const countryLabel =
    typeof formData?.country === 'object' ? formData?.country?.name : formData?.country;

  const paidViaLabel = method === 'card' ? 'card' : 'mobile';

  const goBackToCheckout = () => {
    navigate('/checkout', { state: checkoutState });
  };

  const validate = () => {
    if (gatewayReady === false) {
      return 'Online payment is temporarily unavailable. Please try again later or contact support.';
    }
    if (selectedCurrency === 'RWF' && Number(orderTotal) < 100) {
      return 'The minimum payment amount is 100 RWF. Please adjust your order.';
    }
    if (method === 'mobile') {
      const phone = normalizeMobilePhone(mobilePhone);
      if (!phone) return 'Enter your MTN or Airtel number (e.g. 0781234567)';
      if (!isValidRwandaMobile(phone)) {
        return 'Enter a valid Rwanda mobile number (10 digits starting with 07, e.g. 0781234567)';
      }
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

  const payWithXentriPay = async (token, order, phoneForOrder, cardPopup) => {
    const paymentMethodLabel =
      method === 'card'
        ? `${cardProvider === 'mastercard' ? 'Mastercard' : 'Visa'} card`
        : `${mobileProvider.toUpperCase()} Mobile Money`;

    const normalizedPhone = normalizeMobilePhone(phoneForOrder || mobilePhone || formData?.phone);

    const { response: payRes, data: payData } = await apiFetch(
      `${API_BASE_URL}/payments/xentripay/collect`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          orderId: order.id,
          phone: normalizedPhone || undefined,
          method: method === 'card' ? 'card' : 'mobile',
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
          ? payData?.message || 'Payments are unavailable from the server. Contact support.'
          : payRes.status === 504
            ? 'Payment gateway timed out. Try again in a moment.'
            : payData?.message || 'Payment could not be started';
      throw new Error([msg, detail].filter(Boolean).join(' — '));
    }

    if (method === 'card') {
      const checkoutUrl = String(payData.paymentUrl || '').trim();
      if (!checkoutUrl) {
        throw new Error('XentriPay did not return a secure card checkout link. Try mobile money or contact support.');
      }

      setActiveOrderId(order.id);
      setOrderSuccess({
        orderId: order.id,
        orderNumber: order.orderNumber,
        paymentMethod: paymentMethodLabel,
        paymentStatus: 'pending',
      });

      const launch = launchCardCheckoutInNewTab(
        checkoutUrl,
        {
          orderId: order.id,
          orderNumber: order.orderNumber,
          paymentMethod: paymentMethodLabel,
        },
        cardPopup
      );

      setCardCheckoutUrl(launch.checkoutUrl || checkoutUrl);

      if (launch.blocked) {
        toast.error('Popup blocked — use the button below to open XentriPay checkout.', {
          position: 'bottom-center',
          duration: 8000,
        });
      } else {
        toast.success('Complete your card payment in the XentriPay tab. This page will update automatically.', {
          position: 'bottom-center',
          duration: 8000,
        });
      }

      setPaymentStep('pending');
      setPaymentPendingMessage(
        'XentriPay opened in a new tab. Complete your card payment there — this page will confirm automatically when paid.'
      );
      beginPaymentPolling(order.id, order.orderNumber, paymentMethodLabel, cardPopup);
      return;
    }

    setActiveOrderId(order.id);

    if (method === 'mobile') {
      setPaymentPendingMessage(
        payData.message ||
          `Approve the payment on your ${mobileProvider === 'airtel' ? 'Airtel' : 'MTN'} phone. Order ${order.orderNumber}.`
      );
    }

    setPaymentStep('pending');
    setOrderSuccess({
      orderId: order.id,
      orderNumber: order.orderNumber,
      paymentMethod: paymentMethodLabel,
      paymentStatus: 'pending',
    });

    toast.success('Check your phone to approve the payment.', {
      position: 'bottom-center',
      duration: 6000,
    });

    beginPaymentPolling(order.id, order.orderNumber, paymentMethodLabel);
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
      navigate('/login', { state: { from: '/choose-payment-method', ...checkoutState } });
      return;
    }

    const preparedForm = normalizeFormData(formData);
    const phoneForOrder = normalizeMobilePhone(mobilePhone);
    if (method === 'mobile') {
      if (!isValidRwandaMobile(phoneForOrder)) {
        toast.error('Enter a valid Rwanda mobile number (e.g. 0781234567)', {
          position: 'bottom-center',
        });
        return;
      }
      preparedForm.phone = phoneForOrder;
    }

    let cardPopup = null;
    if (method === 'card') {
      cardPopup = openCardCheckoutPlaceholder();
      cardCheckoutPopupRef.current = cardPopup;
      if (!cardPopup) {
        toast('Allow popups for this site to open XentriPay in a new tab.', {
          position: 'bottom-center',
          duration: 6000,
        });
      }
    }

    setSubmitting(true);
    setPaymentPendingMessage('');
    setCardCheckoutUrl('');
    clearAutoContinue();
    setPaymentStep('processing');
    stopPolling();

    try {
      const order = await createPendingOrder(token, preparedForm);
      await payWithXentriPay(token, order, phoneForOrder, cardPopup);
    } catch (err) {
      setPaymentStep('choose');
      cardCheckoutPopupRef.current = null;
      toast.error(err.message || 'Payment failed. Please try again.', {
        position: 'bottom-center',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleManualStatusCheck = async () => {
    if (!activeOrderId) return;
    setSubmitting(true);
    try {
      const token = localStorage.getItem('token');
      const result = await checkPaymentStatusOnce({
        type: 'order',
        id: activeOrderId,
        token,
      });
      if (result.paid) {
        markPaymentPaid(
          activeOrderId,
          orderSuccess?.orderNumber,
          orderSuccess?.paymentMethod || 'card'
        );
      } else if (result.failed) {
        stopPolling();
        setPaymentStep('choose');
        toast.error('Payment failed. Please try again.', { position: 'bottom-center' });
      } else if (paymentStep !== 'done') {
        toast('Payment still pending — complete it on your phone or in the XentriPay tab.', {
          position: 'bottom-center',
        });
      }
    } catch {
      toast.error('Could not check payment status', { position: 'bottom-center' });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FEF7DD] px-2 pb-8 pt-8 sm:px-4 sm:pt-16 md:pt-20">
      <div className="mx-auto max-w-5xl">
        <div className="mb-4 flex items-center justify-between">
          <button
            type="button"
            onClick={goBackToCheckout}
            className="flex h-8 w-8 items-center justify-center rounded-full border border-black bg-white shadow-md transition-all hover:shadow-lg active:scale-95 sm:h-9 sm:w-9"
            aria-label="Back to checkout"
          >
            <FaArrowLeft className="text-sm text-black sm:text-lg" />
          </button>
          <div className="w-8 sm:w-9" />
        </div>

        <h1 className="mb-6 text-xl font-bold text-[#030303] sm:text-2xl md:text-3xl">
          Choose your payment method
        </h1>

        {paymentStep === 'done' && orderSuccess ? (
          <div className="mb-6 rounded-2xl border-2 border-green-400 bg-green-50 p-6 text-center shadow-md">
            <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-green-600 text-3xl font-bold text-white">
              ✓
            </div>
            <h2 className="text-2xl font-bold text-green-900">Payment successful!</h2>
            <p className="mt-2 text-green-800">
              Order <strong>{orderSuccess.orderNumber}</strong> is paid via {orderSuccess.paymentMethod}.
            </p>
            <p className="mt-1 text-sm text-green-700">
              A confirmation email with your receipt has been sent. No further action is needed.
            </p>
            {autoContinueIn !== null && (
              <p className="mt-2 text-sm font-medium text-green-800">
                Opening your order in {autoContinueIn} second{autoContinueIn === 1 ? '' : 's'}…
              </p>
            )}
            <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:justify-center">
              <button
                type="button"
                onClick={() => navigate(`/orders/${orderSuccess.orderId}`)}
                className="rounded-full bg-[#3F4491] px-6 py-3 font-semibold text-white"
              >
                View order details
              </button>
              <button
                type="button"
                onClick={() => navigate('/')}
                className="rounded-full border border-[#3F4491] px-6 py-3 font-semibold text-[#3F4491]"
              >
                Continue shopping
              </button>
            </div>
          </div>
        ) : (
          orderSuccess && (
            <div
              className={`mb-6 rounded-xl border p-4 ${
                orderSuccess.paymentStatus === 'paid'
                  ? 'border-green-300 bg-green-50 text-green-800'
                  : 'border-[#3F4491]/30 bg-white text-[#3F4491]'
              }`}
            >
              <p className="font-bold">
                {orderSuccess.paymentStatus === 'paid'
                  ? 'Payment completed!'
                  : 'Waiting for payment — complete it in the XentriPay window.'}
              </p>
              <p className="mt-1 text-sm">
                Order <strong>{orderSuccess.orderNumber}</strong> — {orderSuccess.paymentMethod}
              </p>
            </div>
          )
        )}

        <div className="grid grid-cols-1 gap-5 lg:grid-cols-[1.15fr_0.85fr] lg:gap-6">
          <div className="rounded-2xl bg-white p-5 shadow-lg sm:p-6 md:p-8">
            {gatewayReady === false && (
              <div className="mb-4 rounded-lg border border-amber-400 bg-amber-50 px-3 py-2 text-sm text-amber-900">
                Payment gateway is not configured on the server. Orders cannot be paid online until
                XentriPay is enabled.
              </div>
            )}

            {gatewayReady && (
              <p className="mb-3 text-xs text-gray-500">
                Secure payments via XentriPay · Card &amp; Mobile Money (MTN / Airtel)
              </p>
            )}

            {paymentStep !== 'done' ? (
              <>
            <h2 className="mb-4 text-lg font-bold text-black sm:text-xl">
              {paymentStep === 'processing'
                ? method === 'card'
                  ? 'Opening XentriPay in a new tab…'
                  : 'Processing payment…'
                : paymentStep === 'pending'
                  ? 'Waiting for payment confirmation…'
                  : 'Card or mobile money'}
            </h2>

            {method === 'card' && paymentStep === 'choose' && (
              <div className="mb-4 rounded-lg border border-[#3F4491]/25 bg-[#FEF7DD] px-4 py-3 text-sm text-[#3F4491]">
                <p className="font-semibold">XentriPay secure card checkout</p>
                <p className="mt-1 text-gray-700">
                  After you click <strong>Pay with card</strong>, XentriPay opens in a{' '}
                  <strong>new tab</strong> so you can complete Visa or Mastercard payment securely.
                  This page stays open and confirms automatically when payment succeeds.
                </p>
              </div>
            )}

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
                  Select your card brand for reference. XentriPay checkout accepts Visa and
                  Mastercard on one secure page.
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
                  Enter phone number for payment:
                </p>
                <div className="mb-4 flex items-center gap-2">
                  <span className="shrink-0 text-sm font-medium text-gray-700">+250</span>
                  <input
                    type="tel"
                    placeholder="0781234567"
                    value={mobilePhone}
                    onChange={(e) => setMobilePhone(e.target.value)}
                    className={inputClass}
                  />
                </div>
                <p className="text-sm text-gray-600">
                  You will receive a prompt on your {mobileProvider === 'airtel' ? 'Airtel' : 'MTN'}{' '}
                  phone to approve the payment.
                </p>
                <p className="mt-2 text-sm font-bold text-black sm:text-base">
                  Total: {displayTotal}
                </p>
              </>
            )}

            {paymentPendingMessage && (
              <p className="mt-4 rounded-lg border border-[#3F4491]/30 bg-[#FEF7DD] px-3 py-2 text-sm text-[#3F4491]">
                {paymentPendingMessage}
              </p>
            )}

            {paymentStep === 'pending' && (
              <p className="mt-3 text-xs text-gray-500">
                Checking payment with XentriPay automatically — no need to refresh.
              </p>
            )}

            {method === 'card' && cardCheckoutUrl && paymentStep === 'pending' && (
              <a
                href={cardCheckoutUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-3 inline-block text-sm font-semibold text-[#3F4491] underline hover:opacity-80"
              >
                Open XentriPay checkout in new tab
              </a>
            )}

            {(paymentStep === 'pending' || paymentStep === 'processing') && activeOrderId && (
              <button
                type="button"
                onClick={handleManualStatusCheck}
                disabled={submitting}
                className="mt-3 text-sm font-medium text-[#3F4491] underline hover:opacity-80 disabled:opacity-50"
              >
                I completed payment — check status
              </button>
            )}

            {paymentStep !== 'done' && paymentStep !== 'pending' && paymentStep !== 'processing' && (
              <button
                type="button"
                onClick={handlePay}
                disabled={submitting || gatewayReady === false}
                className="mt-6 block w-full rounded-full py-3.5 text-sm font-bold uppercase tracking-wide text-white shadow-md transition-all hover:opacity-90 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60 sm:py-4 sm:text-base"
                style={{ backgroundColor: STORE_ORANGE }}
              >
                {submitting
                  ? method === 'card'
                    ? 'Opening XentriPay…'
                    : 'Processing…'
                  : method === 'card'
                    ? 'PAY WITH CARD'
                    : 'PAY WITH MOBILE MONEY'}
              </button>
            )}
              </>
            ) : (
              <p className="py-8 text-center text-sm text-green-700">
                Payment complete — use the buttons above to view your order or continue shopping.
              </p>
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

            {deliveryFee > 0 && (
              <div className="mb-4 flex items-center justify-between text-sm text-gray-800">
                <span>Delivery fee</span>
                <span className="font-semibold">{formatFrw(deliveryFee)}</span>
              </div>
            )}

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
      </div>
    </div>
  );
};

export default ChoosePaymentMethod;

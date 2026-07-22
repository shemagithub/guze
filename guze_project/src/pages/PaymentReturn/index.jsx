import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { FaCheckCircle, FaSpinner, FaTimesCircle } from 'react-icons/fa';
import LoadingScreen from '~components/LoadingScreen';
import {
  notifyPaymentSuccess,
  startPaymentPolling,
  checkPaymentStatusOnce,
  AUTO_CONTINUE_MS,
} from '~utils/paymentCheckout';

const PaymentReturn = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const orderId = searchParams.get('orderId');
  const customOrderId = searchParams.get('customOrderId');
  const orderNumber = searchParams.get('orderNumber');
  const gatewayRef = searchParams.get('refid') || searchParams.get('rid');
  const gatewayStatus = (searchParams.get('status') || '').toUpperCase();
  const isCustom = Boolean(customOrderId);

  const [status, setStatus] = useState('checking');
  const [message, setMessage] = useState('Confirming your card payment with XentriPay…');
  const [autoContinueIn, setAutoContinueIn] = useState(null);

  useEffect(() => {
    const refId = isCustom ? customOrderId : orderId;
    if (!refId) {
      setStatus('error');
      setMessage('Missing order reference. Return and try again.');
      return undefined;
    }

    const token = localStorage.getItem('token');
    const returnPath = isCustom
      ? `/payment-return?customOrderId=${customOrderId}`
      : `/payment-return?orderId=${orderId}`;

    if (!token) {
      navigate('/login', { state: { from: returnPath } });
      return undefined;
    }

    let redirectTimer = null;
    let countdownTimer = null;
    let stopPolling = null;
    let cancelled = false;

    const cleanup = () => {
      cancelled = true;
      stopPolling?.();
      if (redirectTimer) clearTimeout(redirectTimer);
      if (countdownTimer) clearInterval(countdownTimer);
    };

    const scheduleRedirect = () => {
      const seconds = Math.ceil(AUTO_CONTINUE_MS / 1000);
      setAutoContinueIn(seconds);

      countdownTimer = setInterval(() => {
        setAutoContinueIn((prev) => {
          if (prev === null || prev <= 1) {
            if (countdownTimer) clearInterval(countdownTimer);
            return null;
          }
          return prev - 1;
        });
      }, 1000);

      redirectTimer = setTimeout(() => {
        if (isCustom) {
          navigate('/profile', { state: { activeTab: 'custom-orders' }, replace: true });
        } else {
          navigate(`/orders/${orderId}`, { replace: true });
        }
      }, AUTO_CONTINUE_MS);
    };

    const markPaid = () => {
      try {
        sessionStorage.removeItem('guze_card_checkout');
      } catch {
        /* ignore */
      }

      notifyPaymentSuccess({
        orderId: isCustom ? null : orderId,
        customOrderId: isCustom ? customOrderId : null,
        orderNumber,
        refid: gatewayRef,
      });

      setStatus('paid');
      setMessage(
        isCustom
          ? 'Your custom order payment was successful. Production will begin shortly!'
          : 'Your card payment was successful. Thank you for your order!'
      );
      scheduleRedirect();
    };

    if (gatewayStatus === 'SUCCESS' || gatewayStatus === 'SUCCESSFUL' || gatewayStatus === 'PAID') {
      (async () => {
        const result = await checkPaymentStatusOnce({
          type: isCustom ? 'custom-order' : 'order',
          id: refId,
          token,
        });
        if (cancelled) return;
        if (result.paid) {
          markPaid();
          return;
        }
        stopPolling = startPaymentPolling({
          type: isCustom ? 'custom-order' : 'order',
          id: refId,
          token,
          onPaid: markPaid,
          onFailed: () => {
            setStatus('failed');
            setMessage(
              isCustom
                ? 'Card payment was not completed. You can try again from your profile.'
                : 'Card payment was not completed. You can try again from your order.'
            );
          },
          onTimeout: () => {
            setStatus('pending');
            setMessage(
              'Payment is still processing. If you completed card payment on XentriPay, we will update your order shortly.'
            );
          },
        });
      })();
      return cleanup;
    }

    if (gatewayStatus === 'FAILED' || gatewayStatus === 'FAILURE') {
      setStatus('failed');
      setMessage(
        isCustom
          ? 'Card payment was not completed. You can try again from your profile.'
          : 'Card payment was not completed. You can try again from your order.'
      );
      return undefined;
    }

    stopPolling = startPaymentPolling({
      type: isCustom ? 'custom-order' : 'order',
      id: refId,
      token,
      onTick: (attempt) => {
        if (attempt >= 2) {
          setStatus((current) => (current === 'checking' ? 'pending' : current));
          setMessage('Confirming payment with XentriPay… This usually takes a few seconds.');
        }
      },
      onPaid: markPaid,
      onFailed: () => {
        setStatus('failed');
        setMessage(
          isCustom
            ? 'Card payment was not completed. You can try again from your profile.'
            : 'Card payment was not completed. You can try again from your order.'
        );
      },
      onTimeout: () => {
        setStatus('pending');
        setMessage(
          'Payment is still processing. If you completed card payment on XentriPay, we will update your order shortly.'
        );
      },
    });

    return cleanup;
  }, [orderId, customOrderId, isCustom, navigate, orderNumber, gatewayRef, gatewayStatus]);

  if (!orderId && !customOrderId) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#FEF7DD] px-4">
        <div className="max-w-md rounded-2xl bg-white p-8 text-center shadow-lg">
          <FaTimesCircle className="mx-auto mb-4 text-4xl text-red-500" />
          <p className="text-gray-700">{message}</p>
          <button
            type="button"
            onClick={() => navigate('/profile')}
            className="mt-6 rounded-full bg-[#FFA500] px-6 py-2 font-semibold text-white"
          >
            Go to profile
          </button>
        </div>
      </div>
    );
  }

  if (status === 'checking') {
    return <LoadingScreen fullScreen text={message} bgClassName="bg-[#FEF7DD]" />;
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#FEF7DD] px-4 py-16">
      <div className="w-full max-w-lg rounded-2xl bg-white p-8 text-center shadow-lg">
        {status === 'paid' && <FaCheckCircle className="mx-auto mb-4 text-5xl text-green-500" />}
        {status === 'failed' && <FaTimesCircle className="mx-auto mb-4 text-5xl text-red-500" />}
        {status === 'pending' && (
          <FaSpinner className="mx-auto mb-4 animate-spin text-5xl text-[#3F4491]" />
        )}

        <h1 className="mb-2 text-2xl font-bold text-gray-900">
          {status === 'paid'
            ? 'Payment successful'
            : status === 'failed'
              ? 'Payment not completed'
              : 'Payment processing'}
        </h1>

        {orderNumber && (
          <p className="mb-3 text-sm text-gray-500">
            Reference <span className="font-semibold text-gray-800">{orderNumber}</span>
          </p>
        )}

        <p className="text-gray-700">{message}</p>

        {status === 'paid' && (
          <>
            <p className="mt-3 text-sm text-green-700">
              Your payment is confirmed. A receipt and order confirmation have been emailed to you.
            </p>
            {autoContinueIn !== null && (
              <p className="mt-2 text-sm font-medium text-green-800">
                {isCustom ? 'Opening your custom orders' : 'Opening your order'} in {autoContinueIn}
                second{autoContinueIn === 1 ? '' : 's'}…
              </p>
            )}
          </>
        )}

        <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:justify-center">
          <button
            type="button"
            onClick={() =>
              navigate(isCustom ? '/profile' : `/orders/${orderId}`, {
                state: isCustom ? { activeTab: 'custom-orders' } : undefined,
              })
            }
            className="rounded-full bg-[#3F4491] px-6 py-2.5 font-semibold text-white"
          >
            {isCustom ? 'View custom orders' : 'View order'}
          </button>
          {status !== 'paid' && isCustom && (
            <button
              type="button"
              onClick={() => navigate(`/custom-order/pay/${customOrderId}`)}
              className="rounded-full border border-[#3F4491] px-6 py-2.5 font-semibold text-[#3F4491]"
            >
              Try payment again
            </button>
          )}
          {status !== 'paid' && !isCustom && orderId && (
            <button
              type="button"
              onClick={() => navigate(`/orders/${orderId}`)}
              className="rounded-full border border-[#3F4491] px-6 py-2.5 font-semibold text-[#3F4491]"
            >
              View order status
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export default PaymentReturn;

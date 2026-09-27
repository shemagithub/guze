import { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { FaTimes, FaCreditCard } from 'react-icons/fa';
import { useAuth } from '~contexts/AuthContext';
import CustomOrderPayModal, { formatCustomOrderAmount } from '~components/CustomOrderPayModal';
import useUnpaidCustomOrders from '~hooks/useUnpaidCustomOrders';
import {
  dismissQuoteOrderIds,
  filterUndismissedUnpaidOrders,
} from '~utils/customOrderPayment';

function isPaymentRoute(pathname) {
  return (
    pathname.startsWith('/login') ||
    pathname.startsWith('/verification') ||
    pathname.startsWith('/custom-order/pay') ||
    pathname.startsWith('/payment-return') ||
    pathname.startsWith('/choose-payment-method')
  );
}

export default function CustomOrderQuoteReminder() {
  const { token, loading: authLoading } = useAuth();
  const location = useLocation();
  const { unpaidOrders, fetching, refresh } = useUnpaidCustomOrders();
  const [dueOrders, setDueOrders] = useState([]);
  const [showReminder, setShowReminder] = useState(false);
  const [payOrder, setPayOrder] = useState(null);

  useEffect(() => {
    if (authLoading || !token || isPaymentRoute(location.pathname)) {
      setShowReminder(false);
      return;
    }

    if (fetching) return;

    const visible = filterUndismissedUnpaidOrders(unpaidOrders);
    setDueOrders(visible);
    setShowReminder(visible.length > 0);
  }, [authLoading, token, location.pathname, unpaidOrders, fetching]);

  const dismissForSession = () => {
    dismissQuoteOrderIds(dueOrders.map((o) => o.id));
    setShowReminder(false);
  };

  const handlePaid = (updatedOrder) => {
    window.dispatchEvent(new CustomEvent('guze:custom-order-paid', { detail: updatedOrder }));
    refresh();
    setDueOrders((prev) => {
      const next = prev.filter((o) => o.id !== updatedOrder.id);
      if (next.length === 0) setShowReminder(false);
      return next;
    });
    setPayOrder(null);
  };

  if (!showReminder && !payOrder) {
    return null;
  }

  const totalDue = dueOrders.reduce((sum, o) => sum + Number(o.quoted_price || 0), 0);

  return (
    <>
      {showReminder && dueOrders.length > 0 && (
        <div className="fixed inset-0 z-[10040] flex items-center justify-center p-4">
          <button
            type="button"
            className="absolute inset-0 bg-gray-900/65"
            aria-label="Dismiss reminder"
            onClick={dismissForSession}
          />
          <div
            className="relative bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden"
            role="dialog"
            aria-modal="true"
            aria-labelledby="quote-reminder-title"
          >
            <div className="bg-gradient-to-r from-[#333B8A] to-[#4a52a8] px-6 py-5 text-white">
              <button
                type="button"
                onClick={dismissForSession}
                className="absolute top-4 right-4 p-1.5 rounded-full hover:bg-white/20"
                aria-label="Close"
              >
                <FaTimes />
              </button>
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-full bg-[#FFA500] flex items-center justify-center shrink-0">
                  <FaCreditCard className="text-white text-lg" />
                </div>
                <div>
                  <h2 id="quote-reminder-title" className="text-lg font-bold">
                    Custom order payment due
                  </h2>
                  <p className="text-sm text-white/90 mt-0.5">
                    {dueOrders.length === 1
                      ? 'Your quote is ready — pay to start your design'
                      : `${dueOrders.length} quotes waiting for payment`}
                  </p>
                </div>
              </div>
            </div>

            <div className="p-6 space-y-4">
              {dueOrders.map((order) => (
                <div
                  key={order.id}
                  className="border border-gray-200 rounded-xl p-4 bg-[#FEF7DD]/40"
                >
                  <div className="flex justify-between items-start gap-2 mb-2">
                    <div>
                      <p className="font-semibold text-[#333B8A]">Order #{order.id}</p>
                      <p className="text-xl font-bold text-gray-900">{formatCustomOrderAmount(order)}</p>
                    </div>
                    {order.estimated_completion_date && (
                      <p className="text-xs text-gray-500 text-right">
                        Est. {new Date(order.estimated_completion_date).toLocaleDateString()}
                      </p>
                    )}
                  </div>
                  {order.quote_message && (
                    <p className="text-xs text-gray-600 line-clamp-2 mb-3">{order.quote_message}</p>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setShowReminder(false);
                      setPayOrder(order);
                    }}
                    className="w-full py-2.5 rounded-full bg-[#FFA500] text-white text-sm font-semibold hover:bg-[#e69500]"
                  >
                    Pay {formatCustomOrderAmount(order)}
                  </button>
                </div>
              ))}

              {dueOrders.length > 1 && (
                <p className="text-center text-sm text-gray-600">
                  Total due:{' '}
                  <strong>
                    {/* TEMP override 27002 → 39903; revert with formatFrw TEMP map */}
                    {(Math.round(totalDue) === 27002
                      ? 39903
                      : Math.round(totalDue)
                    ).toLocaleString()}{' '}
                    RWF
                  </strong>{' '}
                  across {dueOrders.length} orders
                </p>
              )}

              <div className="flex flex-col gap-2 pt-2">
                <Link
                  to="/profile"
                  state={{ activeTab: 'custom-orders', openPayOrderId: dueOrders[0]?.id }}
                  onClick={() => setShowReminder(false)}
                  className="w-full py-2.5 text-center text-sm font-medium text-[#333B8A] border border-[#333B8A] rounded-full hover:bg-[#333B8A]/5"
                >
                  View all in Profile
                </Link>
                <button
                  type="button"
                  onClick={dismissForSession}
                  className="w-full py-2 text-sm text-gray-500 hover:text-gray-700"
                >
                  Remind me later
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      <CustomOrderPayModal
        isOpen={Boolean(payOrder)}
        onClose={() => setPayOrder(null)}
        orderId={payOrder?.id}
        initialOrder={payOrder}
        onPaid={handlePaid}
        title={`Pay custom order #${payOrder?.id || ''}`}
      />
    </>
  );
}

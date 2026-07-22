import { Link } from 'react-router-dom';
import { FaCreditCard } from 'react-icons/fa';
import useUnpaidCustomOrders from '~hooks/useUnpaidCustomOrders';
import { formatCustomOrderAmount } from '~components/CustomOrderPayModal';

export default function CustomOrderPaymentBanner() {
  const { unpaidOrders, fetching } = useUnpaidCustomOrders();

  if (fetching || unpaidOrders.length === 0) {
    return null;
  }

  const first = unpaidOrders[0];
  const label =
    unpaidOrders.length === 1
      ? `Custom order #${first.id} — pay ${formatCustomOrderAmount(first)}`
      : `${unpaidOrders.length} custom order quotes ready`;

  return (
    <div
      className="fixed bottom-0 inset-x-0 z-[10050] bg-[#333B8A] text-white shadow-[0_-4px_20px_rgba(0,0,0,0.15)]"
      role="status"
      aria-live="polite"
    >
      <div className="max-w-5xl mx-auto px-4 py-3 flex flex-wrap items-center justify-center gap-x-3 gap-y-2 text-sm font-medium text-center">
        <span className="inline-flex items-center gap-2">
          <FaCreditCard className="text-[#FFA500] shrink-0" aria-hidden />
          <span>{label}</span>
        </span>
        <Link
          to="/profile"
          state={{ activeTab: 'custom-orders', openPayOrderId: first.id }}
          className="inline-flex items-center justify-center px-4 py-1.5 rounded-full bg-[#FFA500] text-white font-bold hover:bg-[#e69500] whitespace-nowrap"
        >
          Pay now
        </Link>
      </div>
    </div>
  );
}

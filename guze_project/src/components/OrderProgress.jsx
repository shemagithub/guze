const STORE_STEPS = [
  { key: 'placed', label: 'Placed' },
  { key: 'payment', label: 'Payment' },
  { key: 'processing', label: 'Processing' },
  { key: 'shipped', label: 'Shipped' },
  { key: 'delivered', label: 'Delivered' },
];

const CUSTOM_STEPS = [
  { key: 'pending', label: 'Submitted' },
  { key: 'reviewing', label: 'Reviewing' },
  { key: 'payment', label: 'Payment' },
  { key: 'in_progress', label: 'In Progress' },
  { key: 'completed', label: 'Completed' },
];

function normalizeStatus(value) {
  return String(value || 'pending').toLowerCase().trim();
}

export function getStoreOrderProgress(paymentStatus, orderStatus) {
  const payment = normalizeStatus(paymentStatus);
  const status = normalizeStatus(orderStatus);

  if (status === 'cancelled') {
    return {
      type: 'cancelled',
      label: 'Order Cancelled',
      steps: STORE_STEPS,
      currentIndex: -1,
      percent: 0,
    };
  }

  const statusRank = {
    pending: 0,
    processing: 1,
    shipped: 2,
    delivered: 3,
  };

  const rank = statusRank[status] ?? 0;
  let currentIndex = 0;

  if (payment === 'paid') {
    currentIndex = Math.max(1, rank + 1);
  } else if (payment === 'failed' || payment === 'refunded') {
    currentIndex = 1;
  } else {
    currentIndex = 0;
  }

  if (status === 'delivered') currentIndex = 4;
  else if (status === 'shipped') currentIndex = Math.max(currentIndex, 3);
  else if (status === 'processing') currentIndex = Math.max(currentIndex, 2);

  const percent = Math.round((currentIndex / (STORE_STEPS.length - 1)) * 100);

  return {
    type: 'store',
    payment,
    status,
    steps: STORE_STEPS,
    currentIndex,
    percent,
    paymentLabel:
      payment === 'paid'
        ? 'Paid'
        : payment === 'failed'
          ? 'Payment Failed'
          : payment === 'refunded'
            ? 'Refunded'
            : 'Awaiting Payment',
  };
}

export function getCustomOrderProgress(status, paymentStatus) {
  const normalized = normalizeStatus(status);
  const payment = normalizeStatus(paymentStatus || 'none');

  if (normalized === 'cancelled') {
    return {
      type: 'cancelled',
      label: 'Order Cancelled',
      steps: CUSTOM_STEPS,
      currentIndex: -1,
      percent: 0,
    };
  }

  const statusRank = {
    pending: 0,
    reviewing: 1,
    awaiting_payment: 2,
    in_progress: 3,
    completed: 4,
  };

  let currentIndex = statusRank[normalized] ?? 0;

  if (normalized === 'awaiting_payment' || payment === 'awaiting_payment') {
    currentIndex = payment === 'paid' ? 3 : 2;
  } else if (payment === 'paid') {
    currentIndex = Math.max(currentIndex, normalized === 'completed' ? 4 : 3);
  } else if (payment === 'failed') {
    currentIndex = Math.max(currentIndex, 2);
  }

  if (normalized === 'completed') currentIndex = 4;
  else if (normalized === 'in_progress') currentIndex = Math.max(currentIndex, payment === 'paid' ? 3 : 2);

  const percent = Math.round((currentIndex / (CUSTOM_STEPS.length - 1)) * 100);

  const paymentLabel =
    payment === 'paid'
      ? 'Paid'
      : payment === 'failed'
        ? 'Payment Failed'
        : payment === 'awaiting_payment' || normalized === 'awaiting_payment'
          ? 'Payment Due'
          : 'Not quoted yet';

  return {
    type: 'custom',
    status: normalized,
    payment,
    steps: CUSTOM_STEPS,
    currentIndex,
    percent,
    paymentLabel,
  };
}

export default function OrderProgress({
  type = 'store',
  paymentStatus,
  orderStatus,
  status,
  compact = false,
  className = '',
}) {
  const progress =
    type === 'custom'
      ? getCustomOrderProgress(status, paymentStatus)
      : getStoreOrderProgress(paymentStatus, orderStatus);

  if (progress.type === 'cancelled') {
    return (
      <div className={`rounded-lg border border-red-200 bg-red-50 px-3 py-2 ${className}`}>
        <p className="text-sm font-medium text-red-700">{progress.label}</p>
      </div>
    );
  }

  if (compact) {
    return (
      <div className={className}>
        <div className="flex items-center justify-between text-xs text-gray-500 mb-1.5">
          <span>Order progress</span>
          <span className="font-medium text-[#333B8A]">{progress.percent}%</span>
        </div>
        <div className="h-2 w-full rounded-full bg-gray-200 overflow-hidden">
          <div
            className="h-full rounded-full bg-gradient-to-r from-[#FFA500] to-[#333B8A] transition-all duration-500"
            style={{ width: `${progress.percent}%` }}
          />
        </div>
        <p className="mt-1.5 text-xs text-gray-600">
          Current step:{' '}
          <span className="font-medium text-gray-800">
            {progress.steps[progress.currentIndex]?.label || 'In progress'}
          </span>
          {progress.paymentLabel ? ` · ${progress.paymentLabel}` : ''}
        </p>
      </div>
    );
  }

  return (
    <div className={`rounded-xl border border-gray-200 bg-gray-50 p-4 ${className}`}>
      <div className="flex items-center justify-between mb-4">
        <p className="text-sm font-semibold text-gray-800">Order Progress</p>
        <span className="text-xs font-medium text-[#333B8A]">{progress.percent}% complete</span>
      </div>

      <div className="relative">
        <div className="absolute left-0 right-0 top-4 h-0.5 bg-gray-200" />
        <div
          className="absolute left-0 top-4 h-0.5 bg-[#FFA500] transition-all duration-500"
          style={{
            width:
              progress.steps.length > 1
                ? `${(progress.currentIndex / (progress.steps.length - 1)) * 100}%`
                : '0%',
          }}
        />

        <div className="relative grid gap-2" style={{ gridTemplateColumns: `repeat(${progress.steps.length}, minmax(0, 1fr))` }}>
          {progress.steps.map((step, index) => {
            const isComplete = index < progress.currentIndex;
            const isCurrent = index === progress.currentIndex;
            const isUpcoming = index > progress.currentIndex;

            return (
              <div key={step.key} className="flex flex-col items-center text-center">
                <div
                  className={`z-10 flex h-8 w-8 items-center justify-center rounded-full border-2 text-xs font-bold transition-colors ${
                    isComplete
                      ? 'border-[#333B8A] bg-[#333B8A] text-white'
                      : isCurrent
                        ? 'border-[#FFA500] bg-[#FFA500] text-white'
                        : 'border-gray-300 bg-white text-gray-400'
                  }`}
                >
                  {isComplete ? '✓' : index + 1}
                </div>
                <p
                  className={`mt-2 text-[11px] leading-tight sm:text-xs ${
                    isCurrent ? 'font-semibold text-[#333B8A]' : isUpcoming ? 'text-gray-400' : 'text-gray-700'
                  }`}
                >
                  {step.label}
                </p>
              </div>
            );
          })}
        </div>
      </div>

      <p className="mt-4 text-xs text-gray-600">
        Payment: <span className="font-medium text-gray-800">{progress.paymentLabel}</span>
        {type === 'store' && (
          <>
            {' · '}
            Fulfillment:{' '}
            <span className="font-medium text-gray-800 capitalize">
              {normalizeStatus(orderStatus).replace('_', ' ')}
            </span>
          </>
        )}
        {type === 'custom' && (
          <>
            {' · '}
            Status:{' '}
            <span className="font-medium text-gray-800 capitalize">
              {normalizeStatus(status).replace(/_/g, ' ')}
            </span>
          </>
        )}
      </p>
    </div>
  );
}

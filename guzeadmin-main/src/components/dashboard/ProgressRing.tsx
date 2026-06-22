type ProgressRingProps = {
  percent: number;
  label?: string;
};

const ProgressRing = ({ percent, label = "Conversion rate" }: ProgressRingProps) => {
  const clamped = Math.min(100, Math.max(0, percent));
  const angle = (clamped / 100) * 180;

  return (
    <div className="flex flex-col items-center justify-center py-2">
      <div className="guze-dash-gauge">
        <div
          className="guze-dash-gauge-fill"
          style={{ transform: `rotate(${angle}deg)` }}
        />
        <div className="guze-dash-gauge-center">
          <span className="text-2xl font-bold text-primary">{clamped}%</span>
        </div>
      </div>
      <p className="mt-3 text-sm font-medium text-gray-600">{label}</p>
      <div className="mt-4 flex flex-wrap justify-center gap-4 text-xs text-gray-500">
        <span className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-primary" />
          Orders
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-accent" />
          Revenue
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-sm bg-gray-200" />
          Pending
        </span>
      </div>
    </div>
  );
};

export default ProgressRing;

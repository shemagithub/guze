import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { formatFrw } from "../../utils/currency";

const WEEKLY_DATA = [
  { day: "S", orders: 42, revenue: 3200 },
  { day: "M", orders: 58, revenue: 4100 },
  { day: "T", orders: 74, revenue: 5200 },
  { day: "W", orders: 48, revenue: 3800 },
  { day: "T", orders: 65, revenue: 4600 },
  { day: "F", orders: 88, revenue: 6100 },
  { day: "S", orders: 52, revenue: 3900 },
];

const WeeklyAnalyticsChart = () => (
  <div className="h-[220px] w-full sm:h-[260px]">
    <ResponsiveContainer width="100%" height="100%">
      <BarChart data={WEEKLY_DATA} barGap={6} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e8eaed" />
        <XAxis
          dataKey="day"
          axisLine={false}
          tickLine={false}
          tick={{ fill: "#9ca3af", fontSize: 12 }}
        />
        <YAxis hide />
        <Tooltip
          cursor={{ fill: "rgba(44, 44, 108, 0.06)" }}
          content={({ active, payload }) => {
            if (!active || !payload?.length) return null;
            const orders = payload[0]?.value;
            const revenue = payload[1]?.value;
            return (
              <div className="rounded-xl bg-primary px-3 py-2 text-xs text-white shadow-lg">
                <p className="font-semibold">{orders} orders</p>
                <p className="text-white/80">{formatFrw(revenue)}</p>
              </div>
            );
          }}
        />
        <Bar dataKey="orders" fill="#2c2c6c" radius={[8, 8, 0, 0]} maxBarSize={28} />
        <Bar dataKey="revenue" fill="#ffb400" radius={[8, 8, 0, 0]} maxBarSize={28} />
      </BarChart>
    </ResponsiveContainer>
  </div>
);

export default WeeklyAnalyticsChart;

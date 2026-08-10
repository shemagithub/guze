import { Link } from "react-router-dom";
import { useEffect, useState } from "react";
import {
  HiOutlineCalendar,
  HiOutlineShoppingCart,
  HiOutlineUserGroup,
  HiOutlineCurrencyDollar,
  HiOutlineVideoCamera,
  HiOutlinePlus,
} from "react-icons/hi2";
import {
  DashboardStatCard,
  DashboardWidget,
  ProgressRing,
  WeeklyAnalyticsChart,
} from "../components/dashboard";
import { getAllOrders } from "../api/adminOrders";
import { listUsersWithLastLogin } from "../api/adminUsers";
import type { AdminOrder } from "../api/adminOrders";
import { formatFrw } from "../utils/currency";
import { API_BASE_URL } from "../config/api";

type Summary = {
  totalRevenue: number;
  totalOrders: number;
  activeUsers: number;
  conversionRate: number;
  deltas: { revenue: number; orders: number; users: number; conversion: number };
};

const defaultSummary: Summary = {
  totalRevenue: 0,
  totalOrders: 0,
  activeUsers: 0,
  conversionRate: 0,
  deltas: { revenue: 0, orders: 0, users: 0, conversion: 0 },
};

const formatDelta = (n: number) => `${n >= 0 ? "+" : ""}${n}%`;

const monthTrendLabel = (n: number) =>
  n < 0 ? "Decreased from last month" : "Increased from last month";

const orderStatusClass = (status: string) => {
  const s = status?.toLowerCase() ?? "";
  if (s === "completed" || s === "paid") return "guze-dash-status--done";
  if (s === "pending" || s === "processing") return "guze-dash-status--progress";
  return "guze-dash-status--pending";
};

const Dashboard = () => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [summary, setSummary] = useState<Summary>(defaultSummary);
  const [loginStats, setLoginStats] = useState<{
    last24h?: number;
    last7d?: number;
    last7Days?: number;
    total?: number;
  } | null>(null);
  const [recentOrders, setRecentOrders] = useState<AdminOrder[]>([]);
  const [recentUsers, setRecentUsers] = useState<
    { name: string; email: string; role?: string; status?: string }[]
  >([]);

  useEffect(() => {
    const fetchSummary = async () => {
      try {
        setLoading(true);
        setError(null);
        const res = await fetch(`${API_BASE_URL}/dashboard/summary`);
        if (!res.ok) throw new Error("Failed to load dashboard summary");
        const json = await res.json();
        const data = json?.data;
        if (data) {
          setSummary({
            totalRevenue: Number(data.totalRevenue ?? defaultSummary.totalRevenue),
            totalOrders: Number(data.totalOrders ?? defaultSummary.totalOrders),
            activeUsers: Number(data.activeUsers ?? defaultSummary.activeUsers),
            conversionRate: Number(data.conversionRate ?? defaultSummary.conversionRate),
            deltas: {
              revenue: Number(data?.deltas?.revenue ?? defaultSummary.deltas.revenue),
              orders: Number(data?.deltas?.orders ?? defaultSummary.deltas.orders),
              users: Number(data?.deltas?.users ?? defaultSummary.deltas.users),
              conversion: Number(data?.deltas?.conversion ?? defaultSummary.deltas.conversion),
            },
          });
        }
      } catch (e: unknown) {
        setError(e instanceof Error ? e.message : "Unable to load dashboard summary");
      } finally {
        setLoading(false);
      }
    };
    fetchSummary();
  }, []);

  useEffect(() => {
    const token = localStorage.getItem("token") || sessionStorage.getItem("token");
    if (!token) return;
    fetch(`${API_BASE_URL}/login-history/stats`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => {
        if (json?.success && json?.data) setLoginStats(json.data);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    getAllOrders({ limit: 5, page: 1 })
      .then((res) => setRecentOrders(res.orders?.slice(0, 5) ?? []))
      .catch(() => setRecentOrders([]));

    listUsersWithLastLogin()
      .then((users) => setRecentUsers(users.slice(0, 4)))
      .catch(() => setRecentUsers([]));
  }, []);

  return (
    <div className="pb-8 font-sans">
      {/* Header */}
      <div className="mb-6 flex flex-col gap-4 sm:mb-8 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 sm:text-3xl">Dashboard</h1>
          <p className="mt-1 max-w-xl text-sm text-gray-500 sm:text-base">
            {loading
              ? "Loading latest metrics…"
              : "Plan, prioritize, and manage your store with ease."}
          </p>
          {error && <p className="mt-1 text-sm text-red-500">{error}</p>}
        </div>
        <div className="flex flex-wrap gap-2">
          <Link to="/products/create-product" className="guze-dash-pill-btn guze-dash-pill-btn--primary">
            <HiOutlinePlus className="text-lg" />
            Add product
          </Link>
          <Link to="/orders" className="guze-dash-pill-btn guze-dash-pill-btn--outline">
            View orders
          </Link>
        </div>
      </div>

      {/* Stat cards */}
      <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <DashboardStatCard
          featured
          label="Total revenue"
          value={formatFrw(summary.totalRevenue)}
          trend={formatDelta(summary.deltas.revenue)}
          trendLabel={monthTrendLabel(summary.deltas.revenue)}
        />
        <DashboardStatCard
          label="Total orders"
          value={summary.totalOrders.toLocaleString()}
          trend={formatDelta(summary.deltas.orders)}
          trendLabel={monthTrendLabel(summary.deltas.orders)}
          icon={<HiOutlineShoppingCart className="text-lg" />}
        />
        <DashboardStatCard
          label="Active users"
          value={summary.activeUsers.toLocaleString()}
          trend={formatDelta(summary.deltas.users)}
          trendLabel={monthTrendLabel(summary.deltas.users)}
          icon={<HiOutlineUserGroup className="text-lg" />}
        />
        <DashboardStatCard
          label="Conversion rate"
          value={`${summary.conversionRate}%`}
          trend={formatDelta(summary.deltas.conversion)}
          trendLabel="Paid vs all orders"
          icon={<HiOutlineCurrencyDollar className="text-lg" />}
        />
      </div>

      {/* Main grid */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Analytics */}
        <div className="lg:col-span-8">
          <DashboardWidget
            title="Store analytics"
            action={
              <span className="text-xs font-medium text-gray-400">This week</span>
            }
          >
            <WeeklyAnalyticsChart />
            <div className="mt-3 flex gap-4 text-xs text-gray-500">
              <span className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-sm bg-primary" />
                Orders
              </span>
              <span className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-sm bg-accent" />
                Revenue
              </span>
            </div>
          </DashboardWidget>
        </div>

        {/* Reminder / quick action */}
        <div className="lg:col-span-4">
          <DashboardWidget title="Quick actions">
            <div className="guze-dash-reminder">
              <p className="text-xs font-semibold uppercase tracking-wide text-primary/70">
                Today
              </p>
              <p className="mt-1 font-bold text-primary">Review pending orders</p>
              <p className="mt-1 text-sm text-gray-600">
                Check new orders and update fulfillment status.
              </p>
              <Link
                to="/orders"
                className="guze-dash-pill-btn guze-dash-pill-btn--accent mt-4 w-full justify-center"
              >
                <HiOutlineVideoCamera className="text-lg" />
                Open orders
              </Link>
            </div>
            <div className="mt-3 flex gap-2">
              <Link
                to="/bookings"
                className="guze-dash-pill-btn guze-dash-pill-btn--outline flex-1 justify-center text-xs"
              >
                <HiOutlineCalendar className="text-base" />
                Bookings
              </Link>
              <Link
                to="/users"
                className="guze-dash-pill-btn guze-dash-pill-btn--outline flex-1 justify-center text-xs"
              >
                <HiOutlineUserGroup className="text-base" />
                Users
              </Link>
            </div>
          </DashboardWidget>
        </div>

        {/* Recent orders */}
        <div className="lg:col-span-4">
          <DashboardWidget
            title="Recent orders"
            action={
              <Link
                to="/orders"
                className="guze-dash-pill-btn guze-dash-pill-btn--outline px-3 py-1 text-xs"
              >
                + View all
              </Link>
            }
          >
            <ul className="space-y-1">
              {recentOrders.length === 0 ? (
                <li className="py-6 text-center text-sm text-gray-400">No orders yet</li>
              ) : (
                recentOrders.map((order) => (
                  <li key={order.id}>
                    <Link to="/orders" className="guze-dash-list-item">
                      <span className="guze-dash-list-icon bg-primary/10 text-primary">
                        <HiOutlineShoppingCart />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-semibold text-gray-800">
                          {order.order_number || `#${order.id}`}
                        </span>
                        <span className="text-xs text-gray-400">
                          {order.customer_first_name} {order.customer_last_name}
                        </span>
                      </span>
                      <span className={`guze-dash-status ${orderStatusClass(order.status)}`}>
                        {order.status}
                      </span>
                    </Link>
                  </li>
                ))
              )}
            </ul>
          </DashboardWidget>
        </div>

        {/* Team / users */}
        <div className="lg:col-span-4">
          <DashboardWidget
            title="Team & users"
            action={
              <Link
                to="/users/create-user"
                className="guze-dash-pill-btn guze-dash-pill-btn--outline px-3 py-1 text-xs"
              >
                + Add user
              </Link>
            }
          >
            <ul className="space-y-1">
              {recentUsers.length === 0 ? (
                <li className="py-6 text-center text-sm text-gray-400">No users loaded</li>
              ) : (
                recentUsers.map((user, i) => (
                  <li key={`${user.email}-${i}`}>
                    <Link to="/users" className="guze-dash-list-item">
                      <span className="guze-dash-list-icon bg-accent/20 text-primary font-bold">
                        {(user.name || user.email || "?")[0].toUpperCase()}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-semibold text-gray-800">
                          {user.name || "User"}
                        </span>
                        <span className="truncate text-xs text-gray-400">{user.email}</span>
                      </span>
                      <span
                        className={`guze-dash-status ${
                          user.status === "active"
                            ? "guze-dash-status--done"
                            : "guze-dash-status--progress"
                        }`}
                      >
                        {user.role || user.status || "Member"}
                      </span>
                    </Link>
                  </li>
                ))
              )}
            </ul>
          </DashboardWidget>
        </div>

        {/* Progress */}
        <div className="lg:col-span-4">
          <DashboardWidget title="Store progress">
            <ProgressRing
              percent={Math.round(summary.conversionRate * 10)}
              label="Performance score"
            />
          </DashboardWidget>
        </div>
      </div>

      {/* Login activity */}
      {loginStats && (
        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-3">
          {[
            { label: "Logins (24h)", value: loginStats.last24h ?? 0 },
            {
              label: "Logins (7 days)",
              value: loginStats.last7d ?? loginStats.last7Days ?? 0,
            },
            { label: "Total logins", value: loginStats.total ?? 0 },
          ].map((item) => (
            <div key={item.label} className="guze-dash-widget p-5">
              <p className="text-sm text-gray-500">{item.label}</p>
              <p className="mt-1 text-2xl font-bold text-primary">
                {Number(item.value).toLocaleString()}
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default Dashboard;

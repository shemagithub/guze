import { ReactNode } from "react";
import { HiOutlineArrowUpRight } from "react-icons/hi2";

type DashboardStatCardProps = {
  label: string;
  value: string;
  trend?: string;
  trendLabel?: string;
  featured?: boolean;
  icon?: ReactNode;
};

const DashboardStatCard = ({
  label,
  value,
  trend,
  trendLabel = "Increased from last month",
  featured = false,
  icon,
}: DashboardStatCardProps) => (
  <div
    className={`guze-dash-stat ${featured ? "guze-dash-stat--featured" : ""}`}
  >
    <div className="guze-dash-stat-top">
      <span className="guze-dash-stat-label">{label}</span>
      <span className={`guze-dash-stat-icon-btn ${featured ? "guze-dash-stat-icon-btn--light" : ""}`}>
        {icon ?? <HiOutlineArrowUpRight className="text-lg" />}
      </span>
    </div>
    <p className="guze-dash-stat-value">{value}</p>
    {trend && (
      <p className={`guze-dash-stat-trend ${featured ? "guze-dash-stat-trend--light" : ""}`}>
        <span className="font-semibold">{trend}</span> {trendLabel}
      </p>
    )}
  </div>
);

export default DashboardStatCard;

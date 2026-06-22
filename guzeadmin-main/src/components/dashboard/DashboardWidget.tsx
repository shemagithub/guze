import { ReactNode } from "react";

type DashboardWidgetProps = {
  title: string;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
};

const DashboardWidget = ({ title, action, children, className = "" }: DashboardWidgetProps) => (
  <div className={`guze-dash-widget ${className}`}>
    <div className="guze-dash-widget-head">
      <h3 className="guze-dash-widget-title">{title}</h3>
      {action}
    </div>
    <div className="guze-dash-widget-body">{children}</div>
  </div>
);

export default DashboardWidget;

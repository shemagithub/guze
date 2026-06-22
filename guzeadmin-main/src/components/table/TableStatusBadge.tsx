import { getStatusVariant } from "./tableUtils";

const variantStyles: Record<
  ReturnType<typeof getStatusVariant>,
  { dot: string; text: string }
> = {
  success: { dot: "bg-emerald-500", text: "text-emerald-600" },
  warning: { dot: "bg-amber-500", text: "text-amber-600" },
  danger: { dot: "bg-red-500", text: "text-red-600" },
  info: { dot: "bg-sky-500", text: "text-sky-600" },
  neutral: { dot: "bg-gray-400", text: "text-gray-500" },
};

type TableStatusBadgeProps = {
  status: string;
  className?: string;
};

const TableStatusBadge = ({ status, className = "" }: TableStatusBadgeProps) => {
  const variant = getStatusVariant(status);
  const styles = variantStyles[variant];

  return (
    <span className={`guze-table-status ${styles.text} ${className}`}>
      <span className={`guze-table-status-dot ${styles.dot}`} aria-hidden />
      <span className="capitalize">{status || "—"}</span>
    </span>
  );
};

export default TableStatusBadge;

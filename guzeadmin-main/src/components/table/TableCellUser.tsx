type TableCellUserProps = {
  name: string;
  subtitle?: string;
  imageUrl?: string | null;
  fallbackInitial?: string;
};

const TableCellUser = ({
  name,
  subtitle,
  imageUrl,
  fallbackInitial,
}: TableCellUserProps) => {
  const initial = (fallbackInitial || name || "?").charAt(0).toUpperCase();

  return (
    <div className="guze-table-cell-user">
      <div className="guze-table-avatar">
        {imageUrl ? (
          <img
            src={imageUrl}
            alt=""
            className="h-full w-full object-cover"
            onError={(e) => {
              (e.currentTarget as HTMLImageElement).style.display = "none";
            }}
          />
        ) : (
          <span className="guze-table-avatar-fallback">{initial}</span>
        )}
      </div>
      <div className="min-w-0">
        <div className="guze-table-cell-primary truncate">{name}</div>
        {subtitle && (
          <div className="guze-table-cell-secondary truncate">{subtitle}</div>
        )}
      </div>
    </div>
  );
};

export default TableCellUser;

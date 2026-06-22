import { ReactNode } from "react";

type GuzeTableProps = {
  children: ReactNode;
  title?: string;
  count?: number;
  className?: string;
};

const GuzeTable = ({ children, title, count, className = "" }: GuzeTableProps) => {
  return (
    <div className={`guze-table-section ${className}`}>
      {title && (
        <h3 className="guze-table-title">
          {title}
          {count != null && <span className="text-gray-400 font-normal"> ({count})</span>}
        </h3>
      )}
      <div className="guze-table-scroll table-responsive">
        <table className="guze-table">{children}</table>
      </div>
    </div>
  );
};

export default GuzeTable;

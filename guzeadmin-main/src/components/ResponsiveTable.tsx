import React from "react";
import GuzeTable from "./table/GuzeTable";

interface ResponsiveTableProps {
  children: React.ReactNode;
  className?: string;
  title?: string;
  count?: number;
}

const ResponsiveTable: React.FC<ResponsiveTableProps> = ({
  children,
  className = "",
  title,
  count,
}) => {
  return (
    <GuzeTable title={title} count={count} className={className}>
      {children}
    </GuzeTable>
  );
};

export default ResponsiveTable;

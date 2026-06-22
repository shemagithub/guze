type TableCellStackProps = {
  primary: string;
  secondary?: string;
};

const TableCellStack = ({ primary, secondary }: TableCellStackProps) => (
  <div>
    <div className="guze-table-cell-primary">{primary}</div>
    {secondary && <div className="guze-table-cell-secondary">{secondary}</div>}
  </div>
);

export default TableCellStack;

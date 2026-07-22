import RowsPerPage from "./RowsPerPage";
import Pagination from "./Pagination";

export interface TablePaginationFooterProps {
  currentPage: number;
  totalPages: number;
  totalItems: number;
  pageSize: number;
  onPageChange: (page: number) => void;
  onPageSizeChange?: (pageSize: number) => void;
  className?: string;
}

const TablePaginationFooter = ({
  currentPage,
  totalPages,
  totalItems,
  pageSize,
  onPageChange,
  onPageSizeChange,
  className = "",
}: TablePaginationFooterProps) => {
  if (totalItems <= 0) {
    return null;
  }

  const handlePageSizeChange = (size: number) => {
    onPageSizeChange?.(size);
    onPageChange(1);
  };

  return (
    <div className={`guze-page-footer ${className}`.trim()}>
      <RowsPerPage value={pageSize} onChange={handlePageSizeChange} />
      <Pagination
        currentPage={currentPage}
        totalPages={totalPages}
        totalItems={totalItems}
        pageSize={pageSize}
        onPageChange={onPageChange}
      />
    </div>
  );
};

export default TablePaginationFooter;

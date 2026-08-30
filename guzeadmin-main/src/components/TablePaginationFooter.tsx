import RowsPerPage from './RowsPerPage';
import Pagination from './Pagination';

export interface TablePaginationFooterProps {
  currentPage: number;
  totalPages: number;
  totalItems: number;
  pageSize: number;
  onPageChange: (page: number) => void;
  onPageSizeChange?: (pageSize: number) => void;
  className?: string;
  compact?: boolean;
  pageSizeOptions?: number[];
}

const TablePaginationFooter = ({
  currentPage,
  totalPages,
  totalItems,
  pageSize,
  onPageChange,
  onPageSizeChange,
  className = '',
  compact = false,
  pageSizeOptions,
}: TablePaginationFooterProps) => {
  if (totalItems <= 0) {
    return null;
  }

  const handlePageSizeChange = (size: number) => {
    onPageSizeChange?.(size);
    onPageChange(1);
  };

  return (
    <div
      className={`guze-page-footer ${compact ? 'guze-page-footer--compact' : ''} ${className}`.trim()}
    >
      <RowsPerPage
        value={pageSize}
        onChange={handlePageSizeChange}
        options={pageSizeOptions}
      />
      <Pagination
        currentPage={currentPage}
        totalPages={totalPages}
        totalItems={totalItems}
        pageSize={pageSize}
        onPageChange={onPageChange}
        compact={compact}
      />
    </div>
  );
};

export default TablePaginationFooter;

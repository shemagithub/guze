import { HiOutlineChevronLeft, HiOutlineChevronRight } from 'react-icons/hi';
import { getPageRange } from '../utils/pagination';

interface PaginationProps {
  currentPage: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  totalItems?: number;
  pageSize?: number;
  className?: string;
  compact?: boolean;
}

const Pagination = ({
  currentPage,
  totalPages,
  onPageChange,
  totalItems,
  pageSize,
  className = '',
  compact = false,
}: PaginationProps) => {
  const safeTotalPages = Math.max(1, totalPages);
  const showSummary =
    typeof totalItems === 'number' && typeof pageSize === 'number' && totalItems > 0;
  const { start, end } =
    showSummary && pageSize
      ? getPageRange(currentPage, pageSize, totalItems)
      : { start: 0, end: 0 };

  const getVisiblePages = () => {
    const delta = compact ? 1 : 2;
    const range: number[] = [];
    const rangeWithDots: (number | string)[] = [];

    if (safeTotalPages <= 1) {
      return [1];
    }

    for (
      let i = Math.max(2, currentPage - delta);
      i <= Math.min(safeTotalPages - 1, currentPage + delta);
      i++
    ) {
      range.push(i);
    }

    if (currentPage - delta > 2) {
      rangeWithDots.push(1, '...');
    } else {
      rangeWithDots.push(1);
    }

    rangeWithDots.push(...range);

    if (currentPage + delta < safeTotalPages - 1) {
      rangeWithDots.push('...', safeTotalPages);
    } else if (safeTotalPages > 1) {
      rangeWithDots.push(safeTotalPages);
    }

    return rangeWithDots;
  };

  const navBtnClass =
    'inline-flex h-9 items-center justify-center gap-1 rounded-full border border-primary/10 bg-white px-3 text-xs font-semibold text-primary transition-colors hover:border-primary/25 hover:bg-primary/5 disabled:cursor-not-allowed disabled:border-transparent disabled:bg-gray-100 disabled:text-gray-400';

  const pageBtnClass = (active: boolean) =>
    `inline-flex h-9 min-w-9 items-center justify-center rounded-full px-2.5 text-xs font-bold transition-colors ${
      active
        ? 'bg-primary text-white shadow-sm'
        : 'border border-primary/10 bg-white text-primary hover:border-primary/25 hover:bg-primary/5'
    }`;

  return (
    <div
      className={`flex flex-wrap items-center justify-end gap-x-3 gap-y-2 ${className}`.trim()}
    >
      {showSummary && (
        <p className="whitespace-nowrap text-xs text-primary/60 sm:text-sm">
          <span className="font-medium text-primary">
            {start}–{end}
          </span>
          <span className="mx-1">of</span>
          <span className="font-medium text-primary">{totalItems}</span>
          <span className="mx-1.5 text-primary/25">·</span>
          <span className="hidden sm:inline">Page </span>
          <span className="font-medium text-primary">{currentPage}</span>
          <span className="mx-0.5">/</span>
          <span className="font-medium text-primary">{safeTotalPages}</span>
        </p>
      )}

      <div className="inline-flex items-center gap-1.5">
        <button
          type="button"
          disabled={currentPage <= 1}
          onClick={() => onPageChange(currentPage - 1)}
          className={navBtnClass}
          aria-label="Previous page"
        >
          <HiOutlineChevronLeft className="h-4 w-4 shrink-0" aria-hidden />
          {!compact && <span className="hidden md:inline">Prev</span>}
        </button>

        <div className="inline-flex items-center gap-1">
          {getVisiblePages().map((page, index) =>
            page === '...' ? (
              <span
                key={`dots-${index}`}
                className="px-1 text-xs font-medium text-primary/40"
              >
                …
              </span>
            ) : (
              <button
                key={page}
                type="button"
                className={pageBtnClass(currentPage === page)}
                onClick={() => onPageChange(page as number)}
                aria-label={`Page ${page}`}
                aria-current={currentPage === page ? 'page' : undefined}
              >
                {page}
              </button>
            )
          )}
        </div>

        <button
          type="button"
          disabled={currentPage >= safeTotalPages}
          onClick={() => onPageChange(currentPage + 1)}
          className={navBtnClass}
          aria-label="Next page"
        >
          {!compact && <span className="hidden md:inline">Next</span>}
          <HiOutlineChevronRight className="h-4 w-4 shrink-0" aria-hidden />
        </button>
      </div>
    </div>
  );
};

export default Pagination;

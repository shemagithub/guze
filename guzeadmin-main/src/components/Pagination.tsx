import React from "react";
import { HiOutlineChevronLeft, HiOutlineChevronRight } from "react-icons/hi";
import GuzeButton from "./GuzeButton";
import { getPageRange } from "../utils/pagination";

interface PaginationProps {
  currentPage: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  totalItems?: number;
  pageSize?: number;
  className?: string;
}

const Pagination: React.FC<PaginationProps> = ({
  currentPage,
  totalPages,
  onPageChange,
  totalItems,
  pageSize,
  className = "",
}) => {
  const safeTotalPages = Math.max(1, totalPages);
  const showSummary =
    typeof totalItems === "number" && typeof pageSize === "number" && totalItems > 0;
  const { start, end } =
    showSummary && pageSize
      ? getPageRange(currentPage, pageSize, totalItems)
      : { start: 0, end: 0 };

  const getVisiblePages = () => {
    const delta = 2;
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
      rangeWithDots.push(1, "...");
    } else {
      rangeWithDots.push(1);
    }

    rangeWithDots.push(...range);

    if (currentPage + delta < safeTotalPages - 1) {
      rangeWithDots.push("...", safeTotalPages);
    } else if (safeTotalPages > 1) {
      rangeWithDots.push(safeTotalPages);
    }

    return rangeWithDots;
  };

  return (
    <div className={`flex flex-col items-stretch gap-3 sm:items-end ${className}`}>
      {showSummary && (
        <p className="text-sm text-gray-600 dark:text-gray-400">
          Showing <span className="font-medium text-gray-800 dark:text-gray-200">{start}</span>
          {"–"}
          <span className="font-medium text-gray-800 dark:text-gray-200">{end}</span> of{" "}
          <span className="font-medium text-gray-800 dark:text-gray-200">{totalItems}</span>
          <span className="mx-2 text-gray-400">·</span>
          Page{" "}
          <span className="font-medium text-gray-800 dark:text-gray-200">{currentPage}</span> of{" "}
          <span className="font-medium text-gray-800 dark:text-gray-200">{safeTotalPages}</span>
        </p>
      )}

      <div className="flex flex-wrap items-center justify-center gap-2 sm:justify-end">
        <GuzeButton
          type="button"
          variant="secondary"
          size="sm"
          disabled={currentPage <= 1}
          onClick={() => onPageChange(currentPage - 1)}
          className="gap-1.5"
          aria-label="Previous page"
        >
          <HiOutlineChevronLeft className="h-4 w-4 shrink-0" aria-hidden />
          <span className="hidden sm:inline">Previous</span>
        </GuzeButton>

        <div className="flex items-center gap-1">
          {getVisiblePages().map((page, index) =>
            page === "..." ? (
              <span key={`dots-${index}`} className="px-2 text-sm text-gray-500">
                ...
              </span>
            ) : (
              <GuzeButton
                key={page}
                type="button"
                variant={currentPage === page ? "primary" : "secondary"}
                size="sm"
                className="min-w-[2.5rem] px-3"
                onClick={() => onPageChange(page as number)}
                aria-label={`Page ${page}`}
                aria-current={currentPage === page ? "page" : undefined}
              >
                {page}
              </GuzeButton>
            )
          )}
        </div>

        <GuzeButton
          type="button"
          variant="secondary"
          size="sm"
          disabled={currentPage >= safeTotalPages}
          onClick={() => onPageChange(currentPage + 1)}
          className="gap-1.5"
          aria-label="Next page"
        >
          <span className="hidden sm:inline">Next</span>
          <HiOutlineChevronRight className="h-4 w-4 shrink-0" aria-hidden />
        </GuzeButton>
      </div>
    </div>
  );
};

export default Pagination;

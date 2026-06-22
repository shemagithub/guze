import React from "react";
import { HiOutlineChevronLeft, HiOutlineChevronRight } from "react-icons/hi";
import GuzeButton from "./GuzeButton";

interface PaginationProps {
  currentPage: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  className?: string;
}

const Pagination: React.FC<PaginationProps> = ({
  currentPage,
  totalPages,
  onPageChange,
  className = "",
}) => {
  const getVisiblePages = () => {
    const delta = 2;
    const range: number[] = [];
    const rangeWithDots: (number | string)[] = [];

    for (
      let i = Math.max(2, currentPage - delta);
      i <= Math.min(totalPages - 1, currentPage + delta);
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

    if (currentPage + delta < totalPages - 1) {
      rangeWithDots.push("...", totalPages);
    } else if (totalPages > 1) {
      rangeWithDots.push(totalPages);
    }

    return rangeWithDots;
  };

  if (totalPages <= 1) {
    return null;
  }

  return (
    <div className={`flex flex-wrap items-center justify-center gap-2 ${className}`}>
      <GuzeButton
        type="button"
        variant="secondary"
        size="sm"
        disabled={currentPage === 1}
        onClick={() => onPageChange(currentPage - 1)}
        className="gap-1"
      >
        <HiOutlineChevronLeft className="h-4 w-4" />
        Previous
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
              className="min-w-[2.5rem] px-4"
              onClick={() => onPageChange(page as number)}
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
        disabled={currentPage === totalPages}
        onClick={() => onPageChange(currentPage + 1)}
        className="gap-1"
      >
        Next
        <HiOutlineChevronRight className="h-4 w-4" />
      </GuzeButton>
    </div>
  );
};

export default Pagination;

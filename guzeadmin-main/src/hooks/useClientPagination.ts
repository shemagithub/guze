import { useEffect, useMemo, useState } from "react";
import { clampPage, getTotalPages, paginateItems } from "../utils/pagination";

export function useClientPagination<T>(items: T[], initialPageSize = 10) {
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(initialPageSize);

  const totalItems = items.length;
  const totalPages = getTotalPages(totalItems, pageSize);
  const currentPage = clampPage(page, totalPages);

  useEffect(() => {
    if (page !== currentPage) {
      setPage(currentPage);
    }
  }, [page, currentPage]);

  const paginatedItems = useMemo(
    () => paginateItems(items, currentPage, pageSize),
    [items, currentPage, pageSize]
  );

  const setPageSizeAndReset = (size: number) => {
    setPageSize(size);
    setPage(1);
  };

  return {
    page: currentPage,
    setPage,
    pageSize,
    setPageSize: setPageSizeAndReset,
    totalPages,
    totalItems,
    paginatedItems,
  };
}

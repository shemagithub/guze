import {
  ExportDropdown,
  GuzeAddButton,
  GuzeFilterPanel,
  GuzeSearchField,
  GuzeSortPanel,
  PanelNumberRange,
  PanelRadioGroup,
  ProductTable,
  TablePaginationFooter,
} from "../components";
import { HiOutlineChevronRight } from "react-icons/hi";
import { formatFrw } from "../utils/currency";
import { exportTableData, type ExportFormat } from "../utils/exportFile";
import { useProducts } from "../hooks/useProducts";
import { useClientPagination } from "../hooks/useClientPagination";
import { useState, useCallback, useEffect } from "react";

const Products = () => {
  const {
    products,
    loading,
    error,
    priceRange,
    handleSearch,
    handlePriceRangeFilter,
    clearFilters,
    deleteProduct,
    patchProduct,
  } = useProducts();

  const [localSearchQuery, setLocalSearchQuery] = useState('');
  const [draftMinPrice, setDraftMinPrice] = useState(priceRange.min);
  const [draftMaxPrice, setDraftMaxPrice] = useState(priceRange.max);
  const [sortBy, setSortBy] = useState("default");
  const [draftSortBy, setDraftSortBy] = useState("default");

  // Debounced search
  useEffect(() => {
    const timer = setTimeout(() => {
      handleSearch(localSearchQuery);
    }, 500);

    return () => clearTimeout(timer);
  }, [localSearchQuery, handleSearch]);

  const handleDelete = useCallback(async (id: number) => {
    try {
      await deleteProduct(id);
    } catch (error) {
      console.error('Failed to delete product:', error);
    }
  }, [deleteProduct]);

  const handleClearFilters = useCallback(() => {
    setLocalSearchQuery('');
    setDraftMinPrice(0);
    setDraftMaxPrice(10000);
    setSortBy("default");
    setDraftSortBy("default");
    clearFilters();
  }, [clearFilters]);

  const applyFilters = useCallback(() => {
    handlePriceRangeFilter(draftMinPrice, draftMaxPrice);
  }, [draftMinPrice, draftMaxPrice, handlePriceRangeFilter]);

  useEffect(() => {
    setDraftMinPrice(priceRange.min);
    setDraftMaxPrice(priceRange.max);
  }, [priceRange.min, priceRange.max]);

  const applySort = useCallback(() => {
    setSortBy(draftSortBy);
  }, [draftSortBy]);

  const sortedProducts = [...products].sort((a, b) => {
    switch (sortBy) {
      case "az":
        return a.title.localeCompare(b.title);
      case "za":
        return b.title.localeCompare(a.title);
      case "newest":
        return (b.id ?? 0) - (a.id ?? 0);
      case "oldest":
        return (a.id ?? 0) - (b.id ?? 0);
      case "price-low":
        return Number(a.price) - Number(b.price);
      case "price-high":
        return Number(b.price) - Number(a.price);
      default:
        return 0;
    }
  });

  const {
    page,
    setPage,
    pageSize,
    setPageSize,
    totalPages,
    totalItems,
    paginatedItems,
  } = useClientPagination(sortedProducts);

  const filtersActive =
    priceRange.min > 0 || priceRange.max < 10000;
  const sortActive = sortBy !== "default";

  const handleExport = useCallback(
    (format: ExportFormat) => {
      exportTableData(format, {
        filename: "products",
        headers: ["Title", "Details", "Material", "Size", "Price", "Discount Price", "Status", "Re-order"],
        rows: sortedProducts.map((product) => [
          product.title,
          product.details || "",
          product.material || "",
          product.size || "",
          product.price != null ? formatFrw(product.price) : "",
          product.discount_price != null ? formatFrw(product.discount_price) : "",
          product.status || "available",
          product.reorder || "on",
        ]),
      });
    },
    [sortedProducts]
  );

  return (
    <div className="guze-page w-full min-w-0">
        <div className="dark:bg-primary-dark bg-secondary py-6 sm:py-8 lg:py-10">
          <div className="guze-page-header mb-6">
            <div className="flex flex-col gap-2 sm:gap-3">
              <h2 className="mobile-heading font-bold dark:text-secondary text-primary">
                All products
              </h2>
              <p className="mobile-text dark:text-secondary text-primary font-normal flex items-center">
                <span>Dashboard</span>{" "}
                <HiOutlineChevronRight className="text-sm sm:text-base" />{" "}
                <span>All products</span>
              </p>
            </div>
            <div className="guze-page-actions">
              <ExportDropdown onExport={handleExport} disabled={products.length === 0} />
              <GuzeAddButton to="/products/create-product" label="Add a product" />
            </div>
          </div>

          {/* Error Display */}
          {error && (
            <div className="mt-4">
              <div className="rounded border border-red-400 bg-red-100 px-4 py-3 text-red-700">
                {error}
              </div>
            </div>
          )}

          <div className="guze-page-toolbar mt-5">
            <GuzeSearchField
              value={localSearchQuery}
              onChange={setLocalSearchQuery}
              placeholder="Search products..."
              widthClass="w-full sm:max-w-[18rem]"
            />
            <div className="guze-page-toolbar-end">
              <GuzeFilterPanel
                active={filtersActive}
                onApply={applyFilters}
                onResetAll={handleClearFilters}
                sections={[
                  {
                    id: "price",
                    title: "Price range",
                    onReset: () => {
                      setDraftMinPrice(0);
                      setDraftMaxPrice(10000);
                    },
                    children: (
                      <PanelNumberRange
                        min={draftMinPrice}
                        max={draftMaxPrice}
                        onMinChange={setDraftMinPrice}
                        onMaxChange={setDraftMaxPrice}
                      />
                    ),
                  },
                ]}
              />
              <GuzeSortPanel
                active={sortActive}
                onApply={applySort}
                onResetAll={() => {
                  setDraftSortBy("default");
                  setSortBy("default");
                }}
                sections={[
                  {
                    id: "sort",
                    title: "Sort by",
                    onReset: () => setDraftSortBy("default"),
                    children: (
                      <PanelRadioGroup
                        name="product-sort"
                        value={draftSortBy}
                        onChange={setDraftSortBy}
                        options={[
                          { value: "default", label: "Default" },
                          { value: "az", label: "A → Z" },
                          { value: "za", label: "Z → A" },
                          { value: "newest", label: "Newest first" },
                          { value: "oldest", label: "Oldest first" },
                          { value: "price-low", label: "Price: low to high" },
                          { value: "price-high", label: "Price: high to low" },
                        ]}
                      />
                    ),
                  },
                ]}
              />
            </div>
          </div>

          {/* Products Count */}
          <div className="mt-4">
            <p className="text-sm text-gray-600 dark:text-gray-400">
              Showing {totalItems} product{totalItems !== 1 ? 's' : ''}
            </p>
          </div>

          <ProductTable
            products={paginatedItems}
            onDelete={handleDelete}
            onProductPatch={patchProduct}
            loading={loading}
          />

          <TablePaginationFooter
            currentPage={page}
            totalPages={totalPages}
            totalItems={totalItems}
            pageSize={pageSize}
            onPageChange={setPage}
            onPageSizeChange={setPageSize}
          />
        </div>
      </div>
  );
};

export default Products;

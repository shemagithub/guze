import { useState } from "react";
import { Product, ProductReorder, ProductStatus, productAPI } from "../utils/api";
import ImageWithFallback from "./ImageWithFallback";
import { getProductImageUrl } from "../utils/imageUtils";
import { formatFrw } from "../utils/currency";
import { GuzeTable, TableActions, TableCellStack } from "./table";
import { useConfirmDialog } from "../hooks/useConfirmDialog";

const selectClass =
  "w-full min-w-[6.5rem] max-w-[9rem] text-xs bg-transparent border border-gray-300 dark:border-gray-600 rounded px-2 py-1.5 dark:text-secondary text-primary disabled:opacity-50 disabled:cursor-not-allowed focus:outline-none focus:ring-1 focus:ring-primary/40";

interface ProductTableProps {
  products: Product[];
  onDelete: (id: number) => void;
  onProductPatch: (id: number, patch: Partial<Product>) => void;
  loading: boolean;
}

const ProductTable: React.FC<ProductTableProps> = ({
  products,
  onDelete,
  onProductPatch,
  loading,
}) => {
  const [updatingId, setUpdatingId] = useState<number | null>(null);
  const [updatingField, setUpdatingField] = useState<"status" | "reorder" | null>(null);
  const { confirm, confirmDialog } = useConfirmDialog();

  const handleDelete = async (id: number, title?: string) => {
    const ok = await confirm({
      title: "Delete product",
      message: (
        <>
          Are you sure you want to delete{" "}
          <span className="font-semibold text-primary dark:text-secondary">
            {title || `product #${id}`}
          </span>
          ?
        </>
      ),
      warning: "This action cannot be undone.",
      confirmLabel: "Delete product",
      variant: "danger",
    });
    if (ok) onDelete(id);
  };

  const runUpdate = async (
    id: number,
    field: "status" | "reorder",
    fn: () => Promise<void>
  ) => {
    try {
      setUpdatingId(id);
      setUpdatingField(field);
      await fn();
    } catch (e) {
      const message = e instanceof Error ? e.message : "Update failed";
      window.alert(message);
    } finally {
      setUpdatingId(null);
      setUpdatingField(null);
    }
  };

  const handleStatusChange = async (id: number, status: ProductStatus) => {
    await productAPI.updateProductStatus(id, status);
    onProductPatch(id, { status });
  };

  const handleReorderChange = async (id: number, reorder: ProductReorder) => {
    await productAPI.updateProductReorder(id, reorder);
    onProductPatch(id, { reorder });
  };

  if (loading) {
    return <div className="guze-table-empty">Loading products...</div>;
  }

  if (products.length === 0) {
    return <div className="guze-table-empty">No products found</div>;
  }

  return (
    <>
    <GuzeTable title="Products" count={products.length}>
      <thead>
        <tr>
          <th className="guze-table-th-check" scope="col">
            <span className="sr-only">Select</span>
          </th>
          <th scope="col">Product</th>
          <th scope="col">Material</th>
          <th scope="col">Size</th>
          <th scope="col">Price</th>
          <th scope="col">Status</th>
          <th scope="col">Re-order</th>
          <th scope="col" className="text-right">
            Actions
          </th>
        </tr>
      </thead>
      <tbody>
        {products.map((product) => {
          const status = product.status || "available";
          const reorder = product.reorder || "on";
          const isUpdating = updatingId === product.id;

          return (
            <tr key={product.id}>
              <td>
                <input type="checkbox" className="guze-table-checkbox" aria-label={`Select ${product.title}`} />
              </td>
              <td>
                <div className="guze-table-cell-user">
                  <div className="guze-table-avatar">
                    {product.frontimage ? (
                      <ImageWithFallback
                        src={getProductImageUrl(product.frontimage, product.updated_at || product.id) || ""}
                        alt={product.title}
                        className="h-full w-full object-cover"
                        fallbackText=""
                        fallbackClassName="hidden"
                        showLoading={true}
                      />
                    ) : (
                      <span className="guze-table-avatar-fallback">
                        {(product.title || "P").charAt(0)}
                      </span>
                    )}
                  </div>
                  <TableCellStack
                    primary={product.title}
                    secondary={product.details || undefined}
                  />
                </div>
              </td>
              <td>
                <span className="text-gray-600">{product.material || "N/A"}</span>
              </td>
              <td>
                <span className="text-gray-600">{product.size || "N/A"}</span>
              </td>
              <td>
                <TableCellStack
                  primary={formatFrw(product.price)}
                  secondary={
                    product.discount_price && product.discount_price < product.price
                      ? `${formatFrw(product.discount_price)} (discounted)`
                      : undefined
                  }
                />
              </td>
              <td>
                <select
                  value={status}
                  onChange={(e) =>
                    runUpdate(product.id, "status", () =>
                      handleStatusChange(product.id, e.target.value as ProductStatus)
                    )
                  }
                  disabled={isUpdating && updatingField === "status"}
                  className={selectClass}
                  aria-label={`Status for ${product.title}`}
                >
                  <option value="available">Available</option>
                  <option value="sold">Sold</option>
                </select>
              </td>
              <td>
                <select
                  value={reorder}
                  onChange={(e) =>
                    runUpdate(product.id, "reorder", () =>
                      handleReorderChange(product.id, e.target.value as ProductReorder)
                    )
                  }
                  disabled={isUpdating && updatingField === "reorder"}
                  className={selectClass}
                  aria-label={`Re-order for ${product.title}`}
                >
                  <option value="on">On</option>
                  <option value="off">Off</option>
                </select>
              </td>
              <td>
                <TableActions
                  editTo={`/products/edit/${product.id}`}
                  viewTo={`/products/${product.id}`}
                  onDelete={() => handleDelete(product.id, product.title)}
                />
              </td>
            </tr>
          );
        })}
      </tbody>
    </GuzeTable>
    {confirmDialog}
    </>
  );
};

export default ProductTable;

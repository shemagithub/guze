import React from "react";
import { GalleryItem } from "../utils/galleryApi";
import ImageWithFallback from "./ImageWithFallback";
import { getGalleryImageUrl } from "../utils/imageUtils";
import { formatFrw } from "../utils/currency";
import { GuzeTable, TableActions, TableCellStack } from "./table";
import { useConfirmDialog } from "../hooks/useConfirmDialog";

interface GalleryTableProps {
  items: GalleryItem[];
  onDelete: (id: number) => void;
  loading: boolean;
}

const GalleryTable: React.FC<GalleryTableProps> = ({ items, onDelete, loading }) => {
  const { confirm, confirmDialog } = useConfirmDialog();

  const handleDelete = async (id: number, title?: string) => {
    const ok = await confirm({
      title: "Delete artwork",
      message: (
        <>
          Are you sure you want to delete{" "}
          <span className="font-semibold text-primary dark:text-secondary">
            {title || `artwork #${id}`}
          </span>
          ?
        </>
      ),
      warning: "This action cannot be undone.",
      confirmLabel: "Delete artwork",
      variant: "danger",
    });
    if (ok) onDelete(id);
  };

  if (loading) return <div className="guze-table-empty">Loading artworks...</div>;
  if (items.length === 0) return <div className="guze-table-empty">No artworks found</div>;

  return (
    <>
    <GuzeTable title="Art Gallery" count={items.length}>
      <thead>
        <tr>
          <th className="guze-table-th-check" scope="col">
            <span className="sr-only">Select</span>
          </th>
          <th scope="col">Artwork</th>
          <th scope="col">Artist</th>
          <th scope="col">Description</th>
          <th scope="col">Price</th>
          <th scope="col" className="text-right">
            Actions
          </th>
        </tr>
      </thead>
      <tbody>
        {items.map((item) => (
          <tr key={item.id}>
            <td>
              <input type="checkbox" className="guze-table-checkbox" aria-label={`Select ${item.title}`} />
            </td>
            <td>
              <div className="guze-table-cell-user">
                <div className="guze-table-avatar !rounded-lg">
                  {item.frontimage ? (
                    <ImageWithFallback
                      src={getGalleryImageUrl(item.frontimage, item.updated_at || item.id) || ""}
                      alt={item.title}
                      className="h-full w-full object-cover"
                      fallbackText=""
                      fallbackClassName="hidden"
                      showLoading={true}
                    />
                  ) : (
                    <span className="guze-table-avatar-fallback">{(item.title || "A").charAt(0)}</span>
                  )}
                </div>
                <TableCellStack
                  primary={item.title}
                  secondary={item.medium_description || undefined}
                />
              </div>
            </td>
            <td>
              <span className="text-gray-600">{item.artist || "Unknown Artist"}</span>
            </td>
            <td>
              <span className="max-w-xs truncate text-gray-500">{item.description || "No description"}</span>
            </td>
            <td>
              <TableCellStack primary={formatFrw(item.price)} />
            </td>
            <td>
              <TableActions
                editTo={`/gallery/edit/${item.id}`}
                viewTo={`/gallery/${item.id}`}
                onDelete={() => handleDelete(item.id, item.title)}
              />
            </td>
          </tr>
        ))}
      </tbody>
    </GuzeTable>
    {confirmDialog}
    </>
  );
};

export default GalleryTable;

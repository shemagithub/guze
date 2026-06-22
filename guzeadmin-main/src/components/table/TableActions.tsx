import { Link } from "react-router-dom";
import { HiOutlineEye, HiOutlinePencil, HiOutlineTrash } from "react-icons/hi";

type TableActionsProps = {
  editTo?: string;
  viewTo?: string;
  onDelete?: () => void;
  editTitle?: string;
  viewTitle?: string;
  deleteTitle?: string;
};

const TableActions = ({
  editTo,
  viewTo,
  onDelete,
  editTitle = "Edit",
  viewTitle = "View",
  deleteTitle = "Delete",
}: TableActionsProps) => {
  return (
    <div className="guze-table-actions">
      {editTo && (
        <Link to={editTo} className="guze-table-action-edit" title={editTitle}>
          <HiOutlinePencil className="text-base" />
        </Link>
      )}
      {viewTo && (
        <Link to={viewTo} className="guze-table-action-view" title={viewTitle}>
          <HiOutlineEye className="text-base" />
        </Link>
      )}
      {onDelete && (
        <button
          type="button"
          onClick={onDelete}
          className="guze-table-action-delete"
          title={deleteTitle}
        >
          <HiOutlineTrash className="text-lg" />
        </button>
      )}
    </div>
  );
};

export default TableActions;

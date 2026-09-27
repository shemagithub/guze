import { nanoid } from "nanoid";
import { API_BASE_URL, mediaUrl } from "../config/api";
import { useEffect, useState } from "react";
import { listUsersWithLastLogin, deleteUser } from "../api/adminUsers";
import {
  GuzeTable,
  TableActions,
  TableCellStack,
  TableCellUser,
  TableStatusBadge,
  getTableRowClass,
} from "./table";
import TablePaginationFooter from "./TablePaginationFooter";
import { useClientPagination } from "../hooks/useClientPagination";
import { useConfirmDialog } from "../hooks/useConfirmDialog";

interface AdminUser {
  id: number;
  name: string;
  email: string;
  phone?: string;
  role?: string;
  status?: string;
  profile_image?: string | null;
  created_at?: string;
  last_login?: string | null;
  login_count?: number;
  last_ip_address?: string | null;
}

const UserTable = () => {
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string>("");
  const { confirm, confirmDialog } = useConfirmDialog();

  useEffect(() => {
    (async () => {
      try {
        setLoading(true);
        const data = await listUsersWithLastLogin();
        setUsers(data);
      } catch (e: unknown) {
        const msg = e instanceof Error ? e.message : "Failed to load users";
        setError(msg);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const handleDelete = async (id: number, name?: string) => {
    const ok = await confirm({
      title: "Delete user",
      message: (
        <>
          Are you sure you want to delete{" "}
          <span className="font-semibold text-primary dark:text-secondary">
            {name || `user #${id}`}
          </span>
          ?
        </>
      ),
      warning: "This action cannot be undone.",
      confirmLabel: "Delete user",
      variant: "danger",
    });
    if (!ok) return;
    try {
      await deleteUser(id);
      setUsers((prev) => prev.filter((u) => u.id !== id));
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : "Failed to delete user";
      alert(msg);
    }
  };

  const profileUrl = (img?: string | null) => {
    if (!img) return undefined;
    if (img.startsWith("http") || img.startsWith("data:")) return img;
    return mediaUrl(`profileImage/${img}`);
  };

  const {
    page,
    setPage,
    pageSize,
    setPageSize,
    totalPages,
    totalItems,
    paginatedItems,
  } = useClientPagination(users);

  if (loading) return <div className="guze-table-empty">Loading users...</div>;
  if (error) return <div className="guze-table-empty text-red-500">{error}</div>;

  return (
    <>
    <GuzeTable title="Users" count={totalItems}>
      <thead>
        <tr>
          <th className="guze-table-th-check" scope="col">
            <span className="sr-only">Select</span>
          </th>
          <th scope="col">User</th>
          <th scope="col">Email</th>
          <th scope="col">Role</th>
          <th scope="col">Status</th>
          <th scope="col">Last login</th>
          <th scope="col" className="text-right">
            Actions
          </th>
        </tr>
      </thead>
      <tbody>
        {paginatedItems.map((item) => (
          <tr
            key={item.id ?? nanoid()}
            className={getTableRowClass(item.status || item.role)}
          >
            <td>
              <input type="checkbox" className="guze-table-checkbox" aria-label={`Select ${item.name}`} />
            </td>
            <td>
              <TableCellUser
                name={item.name}
                subtitle={item.phone}
                imageUrl={profileUrl(item.profile_image)}
              />
            </td>
            <td>
              <span className="text-gray-600">{item.email}</span>
            </td>
            <td>
              <span className="font-medium capitalize text-gray-700">{item.role || "user"}</span>
            </td>
            <td>
              <TableStatusBadge status={item.status || "active"} />
            </td>
            <td>
              <TableCellStack
                primary={
                  item.last_login
                    ? new Date(item.last_login).toLocaleDateString()
                    : "Never"
                }
                secondary={
                  item.last_login
                    ? new Date(item.last_login).toLocaleTimeString()
                    : undefined
                }
              />
            </td>
            <td>
              <TableActions
                editTo={`/users/${item.id}/edit`}
                viewTo={`/users/${item.id}/view`}
                onDelete={() => handleDelete(item.id, item.name)}
              />
            </td>
          </tr>
        ))}
      </tbody>
    </GuzeTable>
    <TablePaginationFooter
      currentPage={page}
      totalPages={totalPages}
      totalItems={totalItems}
      pageSize={pageSize}
      onPageChange={setPage}
      onPageSizeChange={setPageSize}
    />
    {confirmDialog}
    </>
  );
};

export default UserTable;

import { HiOutlineChevronRight } from "react-icons/hi";
import {
  ExportDropdown,
  GuzeAddButton,
  GuzeSearchField,
  Pagination,
  RowsPerPage,
  UserTable,
} from "../components";
import { useState, useCallback } from "react";
import { listUsersWithLastLogin } from "../api/adminUsers";
import { exportTableData, type ExportFormat } from "../utils/exportFile";

const Users = () => {
  const [searchQuery, setSearchQuery] = useState("");
  const [exporting, setExporting] = useState(false);

  const handleExport = useCallback(async (format: ExportFormat) => {
    try {
      setExporting(true);
      const users = await listUsersWithLastLogin();
      const filtered = searchQuery.trim()
        ? users.filter(
            (u) =>
              u.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
              u.email?.toLowerCase().includes(searchQuery.toLowerCase())
          )
        : users;
      exportTableData(format, {
        filename: "users",
        headers: ["Name", "Email", "Role", "Status", "Last Login"],
        rows: filtered.map((u) => [
          u.name,
          u.email,
          u.role || "user",
          u.status || "active",
          u.last_login ? new Date(u.last_login).toLocaleString() : "Never",
        ]),
      });
    } catch {
      alert("Failed to export users");
    } finally {
      setExporting(false);
    }
  }, [searchQuery]);

  return (
    <div className="guze-page w-full min-w-0">
        <div className="dark:bg-primary-dark bg-secondary py-10">
          <div className="guze-page-header">
            <div className="flex flex-col gap-3">
              <h2 className="text-3xl font-bold leading-7 dark:text-secondary text-primary">
                All users
              </h2>
              <p className="dark:text-secondary text-primary text-base font-normal flex items-center">
                <span>Dashboard</span>{" "}
                <HiOutlineChevronRight className="text-lg" />{" "}
                <span>All users</span>
              </p>
            </div>
            <div className="guze-page-actions">
              <ExportDropdown onExport={handleExport} disabled={exporting} />
              <GuzeAddButton to="/users/create-user" label="Add a user" />
            </div>
          </div>
          <div className="guze-page-toolbar mt-5">
            <GuzeSearchField
              value={searchQuery}
              onChange={setSearchQuery}
              placeholder="Search users..."
              widthClass="w-full sm:max-w-[18rem]"
            />
            <div>
              <select
                className="h-10 w-full cursor-pointer rounded-xl border border-gray-600 bg-secondary pl-3 pr-8 outline-0 hover:border-gray-400 dark:bg-primary-dark dark:text-secondary dark:hover:border-gray-500 sm:w-60"
                name="sort"
                id="sort"
              >
                <option value="default">Sort by</option>
                <option value="az">A-Z</option>
                <option value="za">Z-A</option>
                <option value="newest">Newest</option>
                <option value="oldest">Oldest</option>
              </select>
            </div>
          </div>
          <UserTable />
          <div className="guze-page-footer">
            <RowsPerPage />
            <Pagination currentPage={1} totalPages={1} onPageChange={() => {}} />
          </div>
        </div>
      </div>
  );
};
export default Users;

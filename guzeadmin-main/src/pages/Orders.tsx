
import {
  ExportDropdown,
  GuzeAddButton,
  GuzeFilterPanel,
  GuzeSearchField,
  OrderTable,
  PanelSelect,
  RowsPerPage,
} from "../components";
import { HiOutlineChevronRight } from "react-icons/hi";
import { useState, useCallback } from "react";
import { getAllOrders } from "../api/adminOrders";
import { exportTableData, type ExportFormat } from "../utils/exportFile";
import { formatFrw } from "../utils/currency";

const Orders = () => {
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [paymentStatusFilter, setPaymentStatusFilter] = useState("");
  const [draftStatus, setDraftStatus] = useState("");
  const [draftPayment, setDraftPayment] = useState("");
  const [exporting, setExporting] = useState(false);

  const handleExport = useCallback(
    async (format: ExportFormat) => {
      try {
        setExporting(true);
        const data = await getAllOrders({
          page: 1,
          limit: 10000,
          search: searchTerm || undefined,
          status: statusFilter || undefined,
          payment_status: paymentStatusFilter || undefined,
        });
        exportTableData(format, {
          filename: "orders",
          headers: ["Order", "Customer", "Status", "Payment", "Total", "Date"],
          rows: data.orders.map((o) => [
            o.order_number || o.id,
            `${o.customer_first_name} ${o.customer_last_name}`,
            o.status,
            o.payment_status,
            o.total != null ? formatFrw(o.total) : "",
            o.created_at ? new Date(o.created_at).toLocaleString() : "",
          ]),
        });
      } catch (e) {
        console.error(e);
        alert("Failed to export orders");
      } finally {
        setExporting(false);
      }
    },
    [searchTerm, statusFilter, paymentStatusFilter]
  );

  return (
    <div className="guze-page w-full min-w-0">
        <div className="dark:bg-primary-dark bg-secondary py-6 sm:py-8 lg:py-10">
          <div className="guze-page-header">
            <div className="flex flex-col gap-3">
              <h2 className="text-3xl font-bold leading-7 dark:text-secondary text-primary">
                All orders
              </h2>
              <p className="dark:text-secondary text-primary text-base font-normal flex items-center">
                <span>Dashboard</span>{" "}
                <HiOutlineChevronRight className="text-lg" />{" "}
                <span>All orders</span>
              </p>
            </div>
            <div className="guze-page-actions">
              <ExportDropdown onExport={handleExport} disabled={exporting} />
              <GuzeAddButton to="/orders/create-order" label="Add an order" />
            </div>
          </div>
          <div className="guze-page-toolbar mt-5">
            <GuzeSearchField
              value={searchTerm}
              onChange={setSearchTerm}
              placeholder="Search orders..."
              widthClass="w-full sm:max-w-[18rem]"
            />
            <GuzeFilterPanel
              active={Boolean(statusFilter || paymentStatusFilter)}
              onApply={() => {
                setStatusFilter(draftStatus);
                setPaymentStatusFilter(draftPayment);
              }}
              onResetAll={() => {
                setDraftStatus("");
                setDraftPayment("");
                setStatusFilter("");
                setPaymentStatusFilter("");
              }}
              sections={[
                {
                  id: "status",
                  title: "Order status",
                  onReset: () => setDraftStatus(""),
                  children: (
                    <PanelSelect
                      value={draftStatus}
                      onChange={setDraftStatus}
                      placeholder="All status"
                      options={[
                        { value: "pending", label: "Pending" },
                        { value: "processing", label: "Processing" },
                        { value: "completed", label: "Completed" },
                        { value: "cancelled", label: "Cancelled" },
                      ]}
                    />
                  ),
                },
                {
                  id: "payment",
                  title: "Payment status",
                  onReset: () => setDraftPayment(""),
                  children: (
                    <PanelSelect
                      value={draftPayment}
                      onChange={setDraftPayment}
                      placeholder="All payments"
                      options={[
                        { value: "pending", label: "Pending" },
                        { value: "paid", label: "Paid" },
                        { value: "failed", label: "Failed" },
                      ]}
                    />
                  ),
                },
              ]}
            />
          </div>
          <OrderTable 
            searchTerm={searchTerm}
            statusFilter={statusFilter}
            paymentStatusFilter={paymentStatusFilter}
          />
          <div className="guze-page-footer">
            <RowsPerPage />
            {/* Pagination is now handled within OrderTable component */}
          </div>
        </div>
      </div>
  )
}
export default Orders
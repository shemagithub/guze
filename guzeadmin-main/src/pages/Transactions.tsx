import { useEffect, useMemo, useState } from "react";
import { GuzeButton, GuzeFilterPanel, GuzeSearchField, PanelDateRange, PanelSelect, TablePaginationFooter } from "../components";
import { getTotalPages } from "../utils/pagination";
import { GuzeTable, TableCellStack, TableStatusBadge, getTableRowClass } from "../components/table";
import { formatFrw } from "../utils/currency";
import { API_BASE_URL } from "../config/api";

type Tx = {
  id: number;
  order_number?: string;
  status?: string;
  payment_status?: string;
  payment_method?: string;
  total_amount?: number;
  total?: number;
  created_at?: string;
  user_id?: number;
};

const Transactions = () => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [txs, setTxs] = useState<Tx[]>([]);
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("all");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [draftStatus, setDraftStatus] = useState("all");
  const [draftDateFrom, setDraftDateFrom] = useState("");
  const [draftDateTo, setDraftDateTo] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [totalItems, setTotalItems] = useState(0);

  const fetchTransactions = async () => {
    try {
      setLoading(true);
      setError("");
      const token = localStorage.getItem("token");
      const params = new URLSearchParams();
      if (q.trim()) params.set("q", q.trim());
      if (status !== "all") params.set("status", status);
      if (dateFrom) params.set("dateFrom", dateFrom);
      if (dateTo) params.set("dateTo", dateTo);
      params.set("page", String(page));
      params.set("pageSize", String(pageSize));
      const res = await fetch(
        `${API_BASE_URL}/transactions?${params.toString()}`,
        { headers: token ? { Authorization: `Bearer ${token}` } : undefined }
      );
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to fetch transactions");
      setTxs(Array.isArray(json.items) ? json.items : []);
      setTotalItems(Number(json.total) || 0);
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : "Failed to fetch transactions";
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTransactions();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q, status, dateFrom, dateTo, page, pageSize]);

  const filtered = useMemo(() => txs, [txs]);
  const totalPages = getTotalPages(totalItems, pageSize);

  return (
    <div className="guze-page w-full min-w-0">
      <h3 className="guze-table-title mb-4">Transactions</h3>

      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center">
        <GuzeSearchField
          value={q}
          onChange={(v) => {
            setQ(v);
            setPage(1);
          }}
          placeholder="Order #, status..."
          widthClass="w-full sm:w-72"
        />
        <GuzeFilterPanel
          active={status !== "all" || Boolean(dateFrom) || Boolean(dateTo)}
          onApply={() => {
            setStatus(draftStatus);
            setDateFrom(draftDateFrom);
            setDateTo(draftDateTo);
            setPage(1);
          }}
          onResetAll={() => {
            setDraftStatus("all");
            setDraftDateFrom("");
            setDraftDateTo("");
            setStatus("all");
            setDateFrom("");
            setDateTo("");
            setPage(1);
          }}
          sections={[
            {
              id: "status",
              title: "Status",
              onReset: () => setDraftStatus("all"),
              children: (
                <PanelSelect
                  value={draftStatus}
                  onChange={setDraftStatus}
                  options={[
                    { value: "all", label: "All" },
                    { value: "pending", label: "Pending" },
                    { value: "paid", label: "Paid" },
                    { value: "failed", label: "Failed" },
                    { value: "refunded", label: "Refunded" },
                  ]}
                />
              ),
            },
            {
              id: "date",
              title: "Date range",
              onReset: () => {
                setDraftDateFrom("");
                setDraftDateTo("");
              },
              children: (
                <PanelDateRange
                  from={draftDateFrom}
                  to={draftDateTo}
                  onFromChange={setDraftDateFrom}
                  onToChange={setDraftDateTo}
                />
              ),
            },
          ]}
        />
      </div>

      {loading && <div className="guze-table-empty">Loading transactions...</div>}
      {error && !loading && <div className="guze-table-empty text-red-500">{error}</div>}

      {!loading && !error && (
        <GuzeTable title="Transactions" count={filtered.length}>
          <thead>
            <tr>
              <th className="guze-table-th-check" scope="col">
                <span className="sr-only">Select</span>
              </th>
              <th scope="col">Order</th>
              <th scope="col">Status</th>
              <th scope="col">Total</th>
              <th scope="col">Date</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((t) => (
              <tr key={t.id} className={getTableRowClass(t.status)}>
                <td>
                  <input type="checkbox" className="guze-table-checkbox" aria-label="Select row" />
                </td>
                <td>
                  <span className="guze-table-cell-primary">{t.order_number || `#${t.id}`}</span>
                </td>
                <td>
                  <TableStatusBadge status={t.payment_status || t.status || "pending"} />
                </td>
                <td>
                  <TableCellStack
                    primary={
                      t.total_amount != null
                        ? formatFrw(t.total_amount)
                        : t.total != null
                          ? formatFrw(t.total)
                          : "—"
                    }
                  />
                </td>
                <td>
                  <span className="text-gray-500">
                    {t.created_at ? new Date(t.created_at).toLocaleString() : "—"}
                  </span>
                </td>
              </tr>
            ))}
            {filtered.length === 0 && (
              <tr>
                <td colSpan={5} className="guze-table-empty">
                  No transactions match your filters.
                </td>
              </tr>
            )}
          </tbody>
        </GuzeTable>
      )}

      <TablePaginationFooter
        currentPage={page}
        totalPages={totalPages}
        totalItems={totalItems}
        pageSize={pageSize}
        onPageChange={setPage}
        onPageSizeChange={setPageSize}
        className="mt-4"
      />
    </div>
  );
};

export default Transactions;

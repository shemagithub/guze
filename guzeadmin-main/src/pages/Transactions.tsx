import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  GuzeFilterPanel,
  GuzeSearchField,
  PanelDateRange,
  PanelSelect,
  TablePaginationFooter,
} from "../components";
import { getTotalPages } from "../utils/pagination";
import { GuzeTable, TableCellStack, TableStatusBadge, getTableRowClass } from "../components/table";
import { formatMoney } from "../utils/currency";
import { API_BASE_URL } from "../config/api";

type Tx = {
  id: number;
  order_number?: string;
  source?: "store" | "custom" | string;
  status?: string;
  payment_status?: string;
  payment_method?: string | null;
  total_amount?: number;
  total?: number;
  currency?: string;
  created_at?: string;
  user_id?: number;
  customer_name?: string;
  customer_email?: string;
  customer_phone?: string;
};

const methodLabel = (method?: string | null) => {
  if (!method) return "—";
  const m = method.toLowerCase();
  if (m === "mobile" || m === "momo" || m.includes("mtn") || m.includes("airtel")) {
    return "Mobile Money";
  }
  if (m === "card" || m === "cc") return "Card";
  if (m.includes("whatsapp")) return "WhatsApp assisted";
  if (m === "manual") return "Manual";
  return method;
};

const sourceLabel = (source?: string) =>
  source === "custom" ? "Custom order" : "Store order";

const Transactions = () => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [txs, setTxs] = useState<Tx[]>([]);
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("all");
  const [source, setSource] = useState("all");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [draftStatus, setDraftStatus] = useState("all");
  const [draftSource, setDraftSource] = useState("all");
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
      if (source !== "all") params.set("source", source);
      if (dateFrom) params.set("dateFrom", dateFrom);
      if (dateTo) params.set("dateTo", dateTo);
      params.set("page", String(page));
      params.set("pageSize", String(pageSize));
      const res = await fetch(`${API_BASE_URL}/transactions?${params.toString()}`, {
        headers: token ? { Authorization: `Bearer ${token}` } : undefined,
      });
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
  }, [q, status, source, dateFrom, dateTo, page, pageSize]);

  const filtered = useMemo(() => txs, [txs]);
  const totalPages = getTotalPages(totalItems, pageSize);

  return (
    <div className="guze-page w-full min-w-0">
      <div className="mb-4">
        <h3 className="guze-table-title">Transactions</h3>
        <p className="mt-1 text-sm text-gray-500">
          Paid and pending collections from store checkout and client custom orders (RWF).
        </p>
      </div>

      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center">
        <GuzeSearchField
          value={q}
          onChange={(v) => {
            setQ(v);
            setPage(1);
          }}
          placeholder="Order #, CO-…, name, email…"
          widthClass="w-full sm:w-80"
        />
        <GuzeFilterPanel
          active={
            status !== "all" || source !== "all" || Boolean(dateFrom) || Boolean(dateTo)
          }
          onApply={() => {
            setStatus(draftStatus);
            setSource(draftSource);
            setDateFrom(draftDateFrom);
            setDateTo(draftDateTo);
            setPage(1);
          }}
          onResetAll={() => {
            setDraftStatus("all");
            setDraftSource("all");
            setDraftDateFrom("");
            setDraftDateTo("");
            setStatus("all");
            setSource("all");
            setDateFrom("");
            setDateTo("");
            setPage(1);
          }}
          sections={[
            {
              id: "type",
              title: "Type",
              onReset: () => setDraftSource("all"),
              children: (
                <PanelSelect
                  value={draftSource}
                  onChange={setDraftSource}
                  options={[
                    { value: "all", label: "All types" },
                    { value: "store", label: "Store orders" },
                    { value: "custom", label: "Custom orders" },
                  ]}
                />
              ),
            },
            {
              id: "status",
              title: "Payment status",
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
        <GuzeTable title="Transactions" count={totalItems}>
          <thead>
            <tr>
              <th scope="col">Reference</th>
              <th scope="col">Type</th>
              <th scope="col">Customer</th>
              <th scope="col">Payment</th>
              <th scope="col">Method</th>
              <th scope="col">Amount</th>
              <th scope="col">Date</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((t) => {
              const isCustom = t.source === "custom";
              const ref = t.order_number || (isCustom ? `CO-${t.id}` : `#${t.id}`);
              const amount =
                t.total_amount != null
                  ? t.total_amount
                  : t.total != null
                    ? t.total
                    : null;
              const href = isCustom ? "/custom-orders" : "/orders";

              return (
                <tr
                  key={`${t.source || "store"}-${t.id}`}
                  className={getTableRowClass(t.payment_status || t.status)}
                >
                  <td>
                    <Link
                      to={href}
                      className="guze-table-cell-primary hover:underline"
                      title={isCustom ? "Open custom orders" : "Open store orders"}
                    >
                      {ref}
                    </Link>
                  </td>
                  <td>
                    <span
                      className={`inline-flex rounded-md px-2 py-0.5 text-xs font-medium ${
                        isCustom
                          ? "bg-violet-50 text-violet-700"
                          : "bg-slate-100 text-slate-700"
                      }`}
                    >
                      {sourceLabel(t.source)}
                    </span>
                  </td>
                  <td>
                    <TableCellStack
                      primary={t.customer_name?.trim() || "—"}
                      secondary={t.customer_email || t.customer_phone || undefined}
                    />
                  </td>
                  <td>
                    <TableStatusBadge status={t.payment_status || t.status || "pending"} />
                  </td>
                  <td>
                    <span className="text-sm text-gray-600">{methodLabel(t.payment_method)}</span>
                  </td>
                  <td>
                    <TableCellStack
                      primary={
                        amount != null
                          ? formatMoney(amount, t.currency || "RWF")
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
              );
            })}
            {filtered.length === 0 && (
              <tr>
                <td colSpan={7} className="guze-table-empty">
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

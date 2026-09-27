import { useEffect, useState, useRef, useCallback } from "react";
import { GuzeButton, GuzeFilterPanel, PanelSelect, TablePaginationFooter } from "../components";
import { GuzeTable, TableCellStack, TableStatusBadge, getTableRowClass } from "../components/table";
import { formatMoney } from "../utils/currency";
import {
  getWallet,
  listPaymentTransactions,
  refreshCollectionStatus,
  syncPendingTransactions,
  createPayout,
  validateAccount,
  TELECOM_PROVIDERS,
  type PaymentTransaction,
  type WalletInfo,
} from "../api/payments";

const AUTO_SYNC_MS = 8000;

const Payments = () => {
  const [wallet, setWallet] = useState<WalletInfo | null>(null);
  const [walletLoading, setWalletLoading] = useState(true);
  const [walletError, setWalletError] = useState("");
  const [txs, setTxs] = useState<PaymentTransaction[]>([]);
  const [txLoading, setTxLoading] = useState(false);
  const [txError, setTxError] = useState("");
  const [txType, setTxType] = useState("all");
  const [draftTxType, setDraftTxType] = useState("all");
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [pageSize, setPageSize] = useState(15);

  const [payoutForm, setPayoutForm] = useState({
    customerReference: "",
    telecomProviderId: "63510",
    msisdn: "",
    name: "",
    amount: "",
  });
  const [payoutLoading, setPayoutLoading] = useState(false);
  const [payoutMessage, setPayoutMessage] = useState("");
  const [validateResult, setValidateResult] = useState("");
  const [syncing, setSyncing] = useState(false);
  const [lastSyncedAt, setLastSyncedAt] = useState<Date | null>(null);
  const [syncNote, setSyncNote] = useState("");
  const syncInFlightRef = useRef(false);
  const authFailedRef = useRef(false);

  const markAuthFailed = useCallback(() => {
    if (authFailedRef.current) return;
    authFailedRef.current = true;
    try {
      localStorage.removeItem("token");
    } catch {
      /* ignore */
    }
    setSyncNote("Session expired — please log in again.");
    window.setTimeout(() => {
      window.location.assign("/login");
    }, 400);
  }, []);

  const loadWallet = async () => {
    if (authFailedRef.current) return;
    try {
      setWalletLoading(true);
      setWalletError("");
      const data = await getWallet();
      setWallet(data);
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : "Could not load wallet";
      if (/401|session expired|log in again|unauthorized/i.test(msg)) {
        markAuthFailed();
      }
      setWalletError(msg);
      setWallet(null);
    } finally {
      setWalletLoading(false);
    }
  };

  const loadTransactions = useCallback(
    async ({ syncPending = false, silent = false }: { syncPending?: boolean; silent?: boolean } = {}) => {
      if (authFailedRef.current) return;
      try {
        if (!silent) setTxLoading(true);
        setTxError("");
        const data = await listPaymentTransactions({
          type: txType === "all" ? undefined : txType,
          page,
          pageSize,
          syncPending,
        });
        setTxs(data.items || []);
        setTotal(data.total || 0);
        if (data.syncSummary) {
          const { scanned, updated } = data.syncSummary;
          if (updated > 0) {
            setSyncNote(`Updated ${updated} of ${scanned} pending transaction(s) from XentriPay.`);
          } else if (scanned > 0) {
            setSyncNote(`Checked ${scanned} pending transaction(s) — no status changes yet.`);
          }
        }
        setLastSyncedAt(new Date());
      } catch (e: unknown) {
        const msg = e instanceof Error ? e.message : "Failed to load transactions";
        if (/401|session expired|log in again|unauthorized/i.test(msg) || (e as { status?: number })?.status === 401) {
          markAuthFailed();
        }
        setTxError(msg);
      } finally {
        if (!silent) setTxLoading(false);
      }
    },
    [txType, page, pageSize, markAuthFailed]
  );

  const runAutoSync = useCallback(async () => {
    if (authFailedRef.current || syncInFlightRef.current) return;
    syncInFlightRef.current = true;
    setSyncing(true);
    try {
      const summary = await syncPendingTransactions(40);
      if (summary.updated > 0) {
        setSyncNote(`Auto-sync: ${summary.updated} transaction(s) updated (${summary.paid} paid, ${summary.failed} failed).`);
        await loadTransactions({ syncPending: false, silent: true });
        await loadWallet();
      }
      setLastSyncedAt(new Date());
    } catch (e: unknown) {
      if ((e as { status?: number })?.status === 401 || /401|session expired|log in again|unauthorized/i.test(String((e as Error)?.message || ""))) {
        markAuthFailed();
      }
    } finally {
      setSyncing(false);
      syncInFlightRef.current = false;
    }
  }, [loadTransactions, markAuthFailed]);

  useEffect(() => {
    loadWallet();
  }, []);

  useEffect(() => {
    loadTransactions({ syncPending: true });
  }, [loadTransactions]);

  useEffect(() => {
    const timer = window.setInterval(() => {
      if (authFailedRef.current) return;
      if (document.visibilityState === "visible") {
        runAutoSync();
      }
    }, AUTO_SYNC_MS);

    const onFocus = () => {
      if (!authFailedRef.current) runAutoSync();
    };
    window.addEventListener("focus", onFocus);
    const onVis = () => {
      if (document.visibilityState === "visible" && !authFailedRef.current) runAutoSync();
    };
    document.addEventListener("visibilitychange", onVis);

    return () => {
      window.clearInterval(timer);
      window.removeEventListener("focus", onFocus);
      document.removeEventListener("visibilitychange", onVis);
    };
  }, [runAutoSync]);

  const handleRefreshStatus = async (refid: string) => {
    try {
      setSyncing(true);
      await refreshCollectionStatus(refid);
      await loadTransactions({ syncPending: false });
      await loadWallet();
      setLastSyncedAt(new Date());
    } catch (e: unknown) {
      alert(e instanceof Error ? e.message : "Refresh failed");
    } finally {
      setSyncing(false);
    }
  };

  const handleManualSyncAll = async () => {
    try {
      setSyncing(true);
      setSyncNote("");
      const summary = await syncPendingTransactions(40);
      setSyncNote(
        `Synced ${summary.scanned} pending — ${summary.updated} updated (${summary.paid} paid, ${summary.failed} failed).`
      );
      await loadTransactions({ syncPending: false });
      await loadWallet();
      setLastSyncedAt(new Date());
    } catch (e: unknown) {
      alert(e instanceof Error ? e.message : "Sync failed");
    } finally {
      setSyncing(false);
    }
  };

  const handleValidate = async () => {
    try {
      setValidateResult("");
      const data = await validateAccount({
        accountNumber: payoutForm.msisdn,
        bankId: payoutForm.telecomProviderId,
      });
      setValidateResult(data.data?.registeredName || data.registeredName || "Validated");
      if (data.data?.registeredName || data.registeredName) {
        setPayoutForm((f) => ({
          ...f,
          name: data.data?.registeredName || data.registeredName,
        }));
      }
    } catch (e: unknown) {
      setValidateResult(e instanceof Error ? e.message : "Validation failed");
    }
  };

  const handlePayout = async (e: React.FormEvent) => {
    e.preventDefault();
    setPayoutLoading(true);
    setPayoutMessage("");
    try {
      const ref =
        payoutForm.customerReference ||
        `PAYOUT-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
      const result = await createPayout({
        customerReference: ref,
        telecomProviderId: payoutForm.telecomProviderId,
        msisdn: payoutForm.msisdn,
        name: payoutForm.name,
        amount: Math.round(Number(payoutForm.amount)),
      });
      setPayoutMessage(
        result.payout?.statusMessage || `Payout submitted (${result.payout?.status || "PENDING"})`
      );
      setPayoutForm({
        customerReference: "",
        telecomProviderId: "63510",
        msisdn: "",
        name: "",
        amount: "",
      });
      await loadWallet();
      await loadTransactions();
    } catch (err: unknown) {
      setPayoutMessage(err instanceof Error ? err.message : "Payout failed");
    } finally {
      setPayoutLoading(false);
    }
  };

  const totalPages = Math.max(1, Math.ceil(total / pageSize));

  return (
    <div className="guze-page w-full min-w-0 space-y-8">
      <h3 className="guze-table-title">Payments &amp; Wallet (XentriPay)</h3>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-sm font-medium text-gray-500">XentriPay wallet</p>
              <p className="mt-0.5 text-xs text-gray-400">Available balance for payouts</p>
            </div>
            {wallet?.active === false && (
              <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-800">
                Inactive
              </span>
            )}
          </div>

          {walletLoading ? (
            <p className="mt-4 text-sm text-gray-500">Loading balance…</p>
          ) : wallet ? (
            <>
              <p className="mt-4 text-3xl font-bold tracking-tight text-gray-900">
                {formatMoney(Number(wallet.balance ?? 0), wallet.currency || "RWF")}
              </p>
              <dl className="mt-4 space-y-1 text-sm text-gray-600">
                <div className="flex justify-between gap-4">
                  <dt className="text-gray-500">Business</dt>
                  <dd className="text-right font-medium text-gray-800">{wallet.businessName}</dd>
                </div>
                {wallet.walletId != null && (
                  <div className="flex justify-between gap-4">
                    <dt className="text-gray-500">Wallet ID</dt>
                    <dd className="font-mono text-xs text-gray-700">{wallet.walletId}</dd>
                  </div>
                )}
                {wallet.fetchedAt && (
                  <div className="flex justify-between gap-4">
                    <dt className="text-gray-500">Last updated</dt>
                    <dd className="text-xs text-gray-600">
                      {new Date(wallet.fetchedAt).toLocaleString()}
                    </dd>
                  </div>
                )}
              </dl>
            </>
          ) : (
            <p className="mt-4 text-sm text-red-600">{walletError || "Wallet unavailable"}</p>
          )}

          <GuzeButton
            type="button"
            className="mt-4"
            onClick={loadWallet}
            disabled={walletLoading}
          >
            {walletLoading ? "Refreshing…" : "Refresh balance"}
          </GuzeButton>
        </div>

        <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm sm:col-span-2">
          <p className="mb-3 text-sm font-semibold text-gray-800">Send payout (refund / disbursement)</p>
          <form onSubmit={handlePayout} className="grid gap-3 sm:grid-cols-2">
            <input
              className="rounded-lg border border-gray-300 px-3 py-2 text-sm"
              placeholder="Reference (optional)"
              value={payoutForm.customerReference}
              onChange={(e) => setPayoutForm((f) => ({ ...f, customerReference: e.target.value }))}
            />
            <select
              className="rounded-lg border border-gray-300 px-3 py-2 text-sm"
              value={payoutForm.telecomProviderId}
              onChange={(e) => setPayoutForm((f) => ({ ...f, telecomProviderId: e.target.value }))}
            >
              {TELECOM_PROVIDERS.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.label}
                </option>
              ))}
            </select>
            <input
              className="rounded-lg border border-gray-300 px-3 py-2 text-sm"
              placeholder="Phone (07xxxxxxxx)"
              value={payoutForm.msisdn}
              onChange={(e) => setPayoutForm((f) => ({ ...f, msisdn: e.target.value }))}
              required
            />
            <input
              className="rounded-lg border border-gray-300 px-3 py-2 text-sm"
              placeholder="Recipient name"
              value={payoutForm.name}
              onChange={(e) => setPayoutForm((f) => ({ ...f, name: e.target.value }))}
              required
            />
            <input
              className="rounded-lg border border-gray-300 px-3 py-2 text-sm"
              type="number"
              min={1}
              step={1}
              placeholder="Amount (RWF, whole number)"
              value={payoutForm.amount}
              onChange={(e) => setPayoutForm((f) => ({ ...f, amount: e.target.value }))}
              required
            />
            <div className="flex flex-wrap gap-2 sm:col-span-2">
              <GuzeButton type="button" onClick={handleValidate}>
                Validate name
              </GuzeButton>
              <GuzeButton type="submit" disabled={payoutLoading}>
                {payoutLoading ? "Sending…" : "Send payout"}
              </GuzeButton>
            </div>
          </form>
          {validateResult && (
            <p className="mt-2 text-sm text-[#3F4491]">Account: {validateResult}</p>
          )}
          {payoutMessage && (
            <p className="mt-2 text-sm text-gray-700">{payoutMessage}</p>
          )}
        </div>
      </div>

      <div>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <GuzeFilterPanel
            active={txType !== "all"}
            onApply={() => {
              setTxType(draftTxType);
              setPage(1);
            }}
            onResetAll={() => {
              setDraftTxType("all");
              setTxType("all");
              setPage(1);
            }}
            sections={[
              {
                id: "type",
                title: "Type",
                onReset: () => setDraftTxType("all"),
                children: (
                  <PanelSelect
                    value={draftTxType}
                    onChange={setDraftTxType}
                    options={[
                      { value: "all", label: "All" },
                      { value: "collection", label: "Collections (incoming)" },
                      { value: "payout", label: "Payouts (outgoing)" },
                    ]}
                  />
                ),
              },
            ]}
          />
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs text-gray-500">
              {syncing ? "Syncing with XentriPay…" : "Auto-sync every 8s"}
              {lastSyncedAt ? ` · Last: ${lastSyncedAt.toLocaleTimeString()}` : ""}
            </span>
            <GuzeButton type="button" onClick={handleManualSyncAll} disabled={syncing}>
              {syncing ? "Syncing…" : "Sync all pending"}
            </GuzeButton>
          </div>
        </div>

        {syncNote && (
          <p className="mb-3 rounded-lg border border-[#3F4491]/20 bg-[#FEF7DD] px-3 py-2 text-sm text-[#3F4491]">
            {syncNote}
          </p>
        )}

        {txLoading && <div className="guze-table-empty">Loading gateway transactions…</div>}
        {txError && !txLoading && <div className="guze-table-empty text-red-500">{txError}</div>}

        {!txLoading && !txError && (
          <GuzeTable title="Gateway transactions" count={txs.length}>
            <thead>
              <tr>
                <th scope="col">Type</th>
                <th scope="col">Order / Ref</th>
                <th scope="col">Customer</th>
                <th scope="col">Amount</th>
                <th scope="col">Status</th>
                <th scope="col">Gateway ref</th>
                <th scope="col">Date</th>
                <th scope="col">Actions</th>
              </tr>
            </thead>
            <tbody>
              {txs.map((t) => (
                <tr key={t.id} className={getTableRowClass(t.status)}>
                  <td>
                    <span className="guze-table-cell-primary capitalize">{t.type}</span>
                  </td>
                  <td>
                    <TableCellStack
                      primary={
                        t.display_reference ||
                        t.order_number ||
                        (t.custom_order_id ? `CO-${t.custom_order_id}` : null) ||
                        t.customer_reference ||
                        `#${t.id}`
                      }
                      secondary={
                        [
                          t.order_source === "custom"
                            ? "Custom order"
                            : t.order_source === "store"
                              ? "Store order"
                              : null,
                          t.payment_method || null,
                        ]
                          .filter(Boolean)
                          .join(" · ") || undefined
                      }
                    />
                  </td>
                  <td>
                    <TableCellStack
                      primary={t.recipient_name || [t.customer_first_name, t.customer_last_name].filter(Boolean).join(" ") || "—"}
                      secondary={t.customer_email || t.msisdn}
                    />
                  </td>
                  <td>{formatMoney(t.amount, t.currency)}</td>
                  <td>
                    <TableStatusBadge status={t.status} />
                    {t.gateway_status && t.gateway_status !== t.status && (
                      <span className="mt-0.5 block text-xs text-gray-400">Gateway: {t.gateway_status}</span>
                    )}
                  </td>
                  <td>
                    <span className="text-xs text-gray-600">{t.gateway_refid || "—"}</span>
                  </td>
                  <td>
                    <span className="text-gray-500 text-sm">
                      {t.created_at ? new Date(t.created_at).toLocaleString() : "—"}
                    </span>
                  </td>
                  <td>
                    {(t.type === "collection" || t.type === "payout") &&
                      (t.gateway_refid || t.customer_reference) && (
                      <button
                        type="button"
                        className="text-sm text-[#3F4491] underline disabled:opacity-50"
                        disabled={syncing}
                        onClick={() =>
                          handleRefreshStatus(t.gateway_refid || t.customer_reference || "")
                        }
                      >
                        Sync
                      </button>
                    )}
                  </td>
                </tr>
              ))}
              {txs.length === 0 && (
                <tr>
                  <td colSpan={8} className="guze-table-empty">
                    No gateway transactions yet.
                  </td>
                </tr>
              )}
            </tbody>
          </GuzeTable>
        )}

        <TablePaginationFooter
          currentPage={page}
          totalPages={totalPages}
          totalItems={total}
          pageSize={pageSize}
          onPageChange={setPage}
          onPageSizeChange={setPageSize}
        />
      </div>
    </div>
  );
};

export default Payments;

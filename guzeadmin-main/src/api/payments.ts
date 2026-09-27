import { API_BASE_URL, BACKEND_ORIGIN } from '../config/api';
import { getAuthHeaders } from '../utils/auth';

export interface WalletInfo {
  walletId?: number | null;
  businessAccountId?: number | null;
  businessName?: string;
  /** Numeric balance amount (RWF). */
  balance?: number;
  balanceRaw?: string;
  currency?: string;
  active?: boolean;
  fetchedAt?: string;
}

export interface PaymentTransaction {
  id: number;
  order_id?: number | null;
  custom_order_id?: number | null;
  custom_order_ref?: number | null;
  order_source?: 'store' | 'custom' | 'other' | string;
  display_reference?: string | null;
  type: 'collection' | 'payout';
  provider: string;
  customer_reference?: string;
  gateway_refid?: string;
  amount: number;
  currency: string;
  payment_method?: string;
  status: string;
  gateway_status?: string;
  msisdn?: string;
  recipient_name?: string;
  order_number?: string;
  customer_email?: string;
  customer_first_name?: string;
  customer_last_name?: string;
  created_at: string;
}

export async function getWallet(): Promise<WalletInfo> {
  const res = await fetch(`${API_BASE_URL}/payments/xentripay/wallet`, {
    headers: getAuthHeaders(),
  });

  let data: { message?: string; success?: boolean; wallet?: WalletInfo; hint?: string } = {};
  try {
    data = await res.json();
  } catch {
    if (res.status === 502) {
      throw new Error(
        `Backend unreachable (502). Restart admin dev server and confirm ${BACKEND_ORIGIN} is online.`
      );
    }
  }

  if (res.status === 403) {
    throw new Error(data.message || 'Admin access required');
  }
  if (!res.ok) {
    const hint =
      data.hint ||
      (res.status === 502 || res.status === 503
        ? 'The production backend needs XENTRIPAY_API_KEY in its .env. Deploy the latest backend code and restart the server.'
        : undefined);
    const message = [data.message, hint].filter(Boolean).join(' ');
    throw new Error(message || `Failed to load wallet (${res.status})`);
  }
  if (!data.wallet) {
    throw new Error('Wallet data missing from server response');
  }
  return data.wallet as WalletInfo;
}

export async function listPaymentTransactions(params?: {
  type?: string;
  status?: string;
  page?: number;
  pageSize?: number;
  syncPending?: boolean;
}): Promise<{
  items: PaymentTransaction[];
  total: number;
  page: number;
  pageSize: number;
  syncSummary?: { scanned: number; updated: number; paid: number; failed: number };
}> {
  const qs = new URLSearchParams();
  if (params?.type) qs.set('type', params.type);
  if (params?.status) qs.set('status', params.status);
  if (params?.page) qs.set('page', String(params.page));
  if (params?.pageSize) qs.set('pageSize', String(params.pageSize));
  if (params?.syncPending) qs.set('syncPending', '1');

  const res = await fetch(`${API_BASE_URL}/payments/xentripay/transactions?${qs}`, {
    headers: getAuthHeaders(),
  });
  const data = await res.json().catch(() => ({}));
  if (res.status === 401) {
    const err = new Error(data.message || data.error || 'Session expired. Please log in again.');
    (err as Error & { status?: number }).status = 401;
    throw err;
  }
  if (!res.ok) throw new Error(data.message || 'Failed to load transactions');
  return data;
}

export async function syncPendingTransactions(limit = 40): Promise<{
  scanned: number;
  updated: number;
  paid: number;
  failed: number;
}> {
  const res = await fetch(
    `${API_BASE_URL}/payments/xentripay/transactions/sync-pending?limit=${encodeURIComponent(String(limit))}`,
    { method: 'POST', headers: getAuthHeaders() }
  );
  const data = await res.json().catch(() => ({}));
  if (res.status === 401) {
    const err = new Error(data.message || data.error || 'Session expired. Please log in again.');
    (err as Error & { status?: number }).status = 401;
    throw err;
  }
  if (!res.ok) throw new Error(data.message || 'Failed to sync transactions');
  return {
    scanned: data.scanned ?? 0,
    updated: data.updated ?? 0,
    paid: data.paid ?? 0,
    failed: data.failed ?? 0,
  };
}

export async function refreshCollectionStatus(refid: string) {
  const res = await fetch(`${API_BASE_URL}/payments/xentripay/collections/${encodeURIComponent(refid)}/refresh`, {
    method: 'POST',
    headers: getAuthHeaders(),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.message || 'Failed to refresh status');
  return data;
}

export async function createPayout(body: {
  customerReference: string;
  telecomProviderId: string;
  msisdn: string;
  name: string;
  amount: number;
}) {
  const res = await fetch(`${API_BASE_URL}/payments/xentripay/payouts`, {
    method: 'POST',
    headers: getAuthHeaders(),
    body: JSON.stringify(body),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.message || 'Failed to create payout');
  return data;
}

export async function validateAccount(body: { accountNumber: string; bankId: string }) {
  const res = await fetch(`${API_BASE_URL}/payments/xentripay/validate-account`, {
    method: 'POST',
    headers: getAuthHeaders(),
    body: JSON.stringify(body),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.message || 'Validation failed');
  return data;
}

export async function checkPayoutStatus(customerRef: string) {
  const res = await fetch(
    `${API_BASE_URL}/payments/xentripay/payouts/check-status?customerRef=${encodeURIComponent(customerRef)}`,
    { headers: getAuthHeaders() }
  );
  const data = await res.json();
  if (!res.ok) throw new Error(data.message || 'Failed to check payout status');
  return data;
}

export const TELECOM_PROVIDERS = [
  { id: '63510', label: 'MTN Mobile Money' },
  { id: '63514', label: 'Airtel Rwanda' },
  { id: '63509', label: 'SPENN' },
];

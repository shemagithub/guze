import { API_BASE_URL, BACKEND_ORIGIN } from '../config/api';
import { getAuthHeaders } from '../utils/auth';

export interface CustomOrderImage {
  id: number;
  filename: string;
  original_filename: string;
}

export interface CustomOrder {
  id: number;
  user_id: number | null;
  names: string;
  email: string;
  phone: string;
  idea: string | null;
  shoe_option?: 'company' | 'own';
  shoe_image_filename?: string | null;
  shoe_image_original_filename?: string | null;
  status: 'pending' | 'reviewing' | 'awaiting_payment' | 'in_progress' | 'completed' | 'cancelled';
  quoted_price?: number | null;
  currency?: string;
  payment_status?: 'none' | 'awaiting_payment' | 'paid' | 'failed';
  estimated_completion_date?: string | null;
  quote_message?: string | null;
  quoted_at?: string | null;
  paid_at?: string | null;
  created_at: string;
  updated_at: string;
  images: CustomOrderImage[] | string;
}

export async function getCustomOrders(): Promise<CustomOrder[]> {
  try {
    const res = await fetch(`${API_BASE_URL}/custom-orders`, { headers: getAuthHeaders() });
    
    if (!res.ok) {
      if (res.status === 404) {
        throw new Error('Custom Orders API endpoint not found. Please check if the backend server is running.');
      }
      const errorText = await res.text();
      throw new Error(`HTTP ${res.status}: ${errorText}`);
    }
    
    const data = await res.json();
    return Array.isArray(data) ? data : [];
  } catch (error) {
    if (error instanceof TypeError && error.message.includes('fetch')) {
      throw new Error(`Cannot connect to backend server. Please make sure the server is running on ${BACKEND_ORIGIN}`);
    }
    throw error;
  }
}

export async function getCustomOrderById(id: number): Promise<CustomOrder> {
  const res = await fetch(`${API_BASE_URL}/custom-orders/${id}`, { headers: getAuthHeaders() });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Failed to fetch custom order');
  return data;
}

export async function updateCustomOrderStatus(id: number, status: string): Promise<CustomOrder> {
  const res = await fetch(`${API_BASE_URL}/custom-orders/${id}/status`, {
    method: 'PUT',
    headers: getAuthHeaders(),
    body: JSON.stringify({ status })
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Failed to update custom order status');
  return data.order;
}

export interface QuoteCustomOrderPayload {
  quoted_price: number;
  currency?: string;
  estimated_completion_date?: string;
  quote_message?: string;
}

export async function quoteCustomOrder(id: number, payload: QuoteCustomOrderPayload): Promise<CustomOrder> {
  const res = await fetch(`${API_BASE_URL}/custom-orders/${id}/quote`, {
    method: 'PUT',
    headers: getAuthHeaders(),
    body: JSON.stringify(payload),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Failed to send quote');
  return data.order;
}

export async function markCustomOrderPaid(id: number): Promise<CustomOrder> {
  const res = await fetch(`${API_BASE_URL}/custom-orders/${id}/mark-paid`, {
    method: 'PUT',
    headers: getAuthHeaders(),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Failed to mark order as paid');
  return data.order;
}

/** Re-check XentriPay and sync payment status from gateway. */
export async function syncCustomOrderPayment(id: number): Promise<CustomOrder> {
  const res = await fetch(`${API_BASE_URL}/payments/xentripay/custom-order/${id}/sync`, {
    method: 'POST',
    headers: getAuthHeaders(),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.message || data.error || 'Failed to sync payment');
  return data.customOrder;
}

export async function deleteCustomOrder(id: number): Promise<void> {
  const res = await fetch(`${API_BASE_URL}/custom-orders/${id}`, {
    method: 'DELETE',
    headers: getAuthHeaders()
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Failed to delete custom order');
}

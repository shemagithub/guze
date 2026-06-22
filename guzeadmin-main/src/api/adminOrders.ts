const API_BASE_URL = 'https://backend.guzekustomz.com/api';

function getAuthHeaders() {
  const token = localStorage.getItem('token');
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (token) headers['Authorization'] = `Bearer ${token}`;
  return headers;
}

export interface AdminOrder {
  id: number;
  user_id: number;
  order_number: string;
  status: string;
  payment_method: string;
  payment_status: string;
  subtotal: number;
  shipping: number;
  total: number;
  currency: string;
  // Currency conversion fields
  converted_currency?: string | null;
  converted_subtotal?: number | null;
  converted_shipping?: number | null;
  converted_discount?: number | null;
  converted_total?: number | null;
  customer_first_name: string;
  customer_last_name: string;
  customer_email: string;
  customer_phone: string;
  shipping_address: string;
  shipping_city: string;
  shipping_state: string;
  shipping_country: string;
  shipping_postal_code: string;
  billing_address: string;
  billing_city: string;
  billing_state: string;
  billing_country: string;
  billing_postal_code: string;
  created_at: string;
  updated_at: string;
  user_name: string;
  user_email: string;
  profile_image: string | null;
}

export interface OrdersResponse {
  success: boolean;
  orders: AdminOrder[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export async function getAllOrders(params?: {
  page?: number;
  limit?: number;
  status?: string;
  payment_status?: string;
  search?: string;
}): Promise<OrdersResponse> {
  const queryParams = new URLSearchParams();
  
  if (params?.page) queryParams.append('page', params.page.toString());
  if (params?.limit) queryParams.append('limit', params.limit.toString());
  if (params?.status) queryParams.append('status', params.status);
  if (params?.payment_status) queryParams.append('payment_status', params.payment_status);
  if (params?.search) queryParams.append('search', params.search);

  const url = `${API_BASE_URL}/orders/admin/all${queryParams.toString() ? `?${queryParams.toString()}` : ''}`;
  
  const res = await fetch(url, { headers: getAuthHeaders() });
  const data = await res.json();
  
  if (!res.ok) throw new Error(data.message || 'Failed to fetch orders');
  return data;
}

export async function updateOrderStatus(orderId: number, status: string, paymentStatus?: string) {
  const res = await fetch(`${API_BASE_URL}/orders/${orderId}/status`, {
    method: 'PATCH',
    headers: getAuthHeaders(),
    body: JSON.stringify({ status, paymentStatus })
  });
  
  const data = await res.json();
  if (!res.ok) throw new Error(data.message || 'Failed to update order status');
  return data;
}

export async function updatePaymentStatus(orderId: number, payment_status: string) {
  const res = await fetch(`${API_BASE_URL}/orders/${orderId}/payment-status`, {
    method: 'PATCH',
    headers: getAuthHeaders(),
    body: JSON.stringify({ payment_status })
  });
  
  const data = await res.json();
  if (!res.ok) throw new Error(data.message || 'Failed to update payment status');
  return data;
}

export async function sendInvoice(orderId: number) {
  const res = await fetch(`${API_BASE_URL}/orders/${orderId}/send-invoice`, {
    method: 'POST',
    headers: getAuthHeaders()
  });
  
  const data = await res.json();
  if (!res.ok) throw new Error(data.message || 'Failed to send invoice');
  return data;
}

export async function getOrderById(orderId: number) {
  const res = await fetch(`${API_BASE_URL}/orders/admin/${orderId}`, {
    headers: getAuthHeaders()
  });
  
  const data = await res.json();
  if (!res.ok) throw new Error(data.message || 'Failed to fetch order');
  return data;
}

export async function getOrderWithItems(orderId: number) {
  const res = await fetch(`${API_BASE_URL}/orders/${orderId}`, {
    headers: getAuthHeaders()
  });
  
  const data = await res.json();
  if (!res.ok) throw new Error(data.message || 'Failed to fetch order with items');
  return data;
}

export async function deleteOrder(orderId: number) {
  const res = await fetch(`${API_BASE_URL}/orders/${orderId}`, {
    method: 'DELETE',
    headers: getAuthHeaders()
  });
  
  const data = await res.json();
  if (!res.ok) throw new Error(data.message || 'Failed to delete order');
  return data;
}
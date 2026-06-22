const API_BASE_URL = 'https://backend.guzekustomz.com/api';

function getAuthHeaders() {
  const token = localStorage.getItem('token');
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (token) headers['Authorization'] = `Bearer ${token}`;
  return headers;
}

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
  status: 'pending' | 'reviewing' | 'in_progress' | 'completed' | 'cancelled';
  created_at: string;
  updated_at: string;
  images: CustomOrderImage[] | string;
}

// Get all custom orders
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
      throw new Error('Cannot connect to backend server. Please make sure the server is running on https://backend.guzekustomz.com');
    }
    throw error;
  }
}

// Get custom order by ID
export async function getCustomOrderById(id: number): Promise<CustomOrder> {
  const res = await fetch(`${API_BASE_URL}/custom-orders/${id}`, { headers: getAuthHeaders() });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Failed to fetch custom order');
  return data;
}

// Update custom order status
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

// Delete custom order
export async function deleteCustomOrder(id: number): Promise<void> {
  const res = await fetch(`${API_BASE_URL}/custom-orders/${id}`, {
    method: 'DELETE',
    headers: getAuthHeaders()
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Failed to delete custom order');
}


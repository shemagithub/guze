const API_BASE_URL = 'https://backend.guzekustomz.com/api';

function getAuthHeaders() {
  const token = localStorage.getItem('token');
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (token) headers['Authorization'] = `Bearer ${token}`;
  return headers;
}

export interface Service {
  id: number;
  name: string;
  description: string;
  price: string;
  duration: string;
  category: string;
  icon: string;
  rating: number;
  is_active: boolean;
  created_at?: string;
  updated_at?: string;
}

export interface ServiceStats {
  total: number;
  recent: number;
  averageRating: number | null;
  minRating: number | null;
  maxRating: number | null;
  byCategory: Array<{ category: string; count: number }>;
  byStatus: Array<{ is_active: boolean; count: number }>;
}

export interface SearchFilters {
  q?: string;
  category?: string;
  min_rating?: number;
  max_rating?: number;
}

// Get all services
export async function getServices(category?: string, isActive?: boolean): Promise<{ services: Service[]; count: number }> {
  try {
    const params = new URLSearchParams();
    if (category && category !== 'All') params.append('category', category);
    if (isActive !== undefined) params.append('is_active', isActive.toString());

    const res = await fetch(`${API_BASE_URL}/services?${params}`, { headers: getAuthHeaders() });
    
    if (!res.ok) {
      if (res.status === 404) {
        throw new Error('Services API endpoint not found. Please check if the backend server is running.');
      }
      const errorText = await res.text();
      throw new Error(`HTTP ${res.status}: ${errorText}`);
    }
    
    const data = await res.json();
    return { services: data.services || [], count: data.count || 0 };
  } catch (error) {
    if (error instanceof TypeError && error.message.includes('fetch')) {
      throw new Error('Cannot connect to backend server. Please make sure the server is running on https://backend.guzekustomz.com');
    }
    throw error;
  }
}

// Get service by ID
export async function getServiceById(id: number): Promise<Service> {
  const res = await fetch(`${API_BASE_URL}/services/${id}`, { headers: getAuthHeaders() });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Failed to fetch service');
  return data.service;
}

// Create new service
export async function createService(service: Omit<Service, 'id' | 'created_at' | 'updated_at'>): Promise<Service> {
  const res = await fetch(`${API_BASE_URL}/services`, {
    method: 'POST',
    headers: getAuthHeaders(),
    body: JSON.stringify(service)
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Failed to create service');
  return data.service;
}

// Update service
export async function updateService(id: number, updates: Partial<Service>): Promise<Service> {
  const res = await fetch(`${API_BASE_URL}/services/${id}`, {
    method: 'PUT',
    headers: getAuthHeaders(),
    body: JSON.stringify(updates)
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Failed to update service');
  return data.service;
}

// Delete service
export async function deleteService(id: number): Promise<void> {
  const res = await fetch(`${API_BASE_URL}/services/${id}`, {
    method: 'DELETE',
    headers: getAuthHeaders()
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Failed to delete service');
}

// Search services
export async function searchServices(filters: SearchFilters): Promise<{ services: Service[]; count: number; filters: SearchFilters }> {
  const params = new URLSearchParams();
  if (filters.q) params.append('q', filters.q);
  if (filters.category) params.append('category', filters.category);
  if (filters.min_rating) params.append('min_rating', filters.min_rating.toString());
  if (filters.max_rating) params.append('max_rating', filters.max_rating.toString());

  const res = await fetch(`${API_BASE_URL}/services/search?${params}`, { headers: getAuthHeaders() });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Failed to search services');
  return { services: data.services || [], count: data.count || 0, filters: data.filters };
}

// Get service statistics
export async function getServiceStats(): Promise<ServiceStats> {
  try {
    const res = await fetch(`${API_BASE_URL}/services/stats`, { headers: getAuthHeaders() });
    
    if (!res.ok) {
      if (res.status === 404) {
        throw new Error('Service stats API endpoint not found. Please check if the backend server is running.');
      }
      const errorText = await res.text();
      throw new Error(`HTTP ${res.status}: ${errorText}`);
    }
    
    const data = await res.json();
    return data.stats;
  } catch (error) {
    if (error instanceof TypeError && error.message.includes('fetch')) {
      throw new Error('Cannot connect to backend server. Please make sure the server is running on https://backend.guzekustomz.com');
    }
    throw error;
  }
}

// Get service categories
export async function getServiceCategories(): Promise<string[]> {
  const res = await fetch(`${API_BASE_URL}/services/categories`, { headers: getAuthHeaders() });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Failed to fetch service categories');
  return data.categories || [];
}

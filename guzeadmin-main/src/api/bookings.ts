const API_BASE_URL = 'https://backend.guzekustomz.com/api';

function getAuthHeaders() {
  const token = localStorage.getItem('token');
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (token) headers['Authorization'] = `Bearer ${token}`;
  return headers;
}

export interface Booking {
  id: number;
  service: string;
  number_of_people: number;
  booking_date: string;
  booking_time: string;
  first_name: string;
  last_name: string;
  phone?: string;
  email: string;
  user_id?: number | null;
  session?: string | null;
  status?: string;
  notes?: string;
  created_at?: string;
  updated_at?: string;
}

export interface BookingStats {
  total: number;
  recent: number;
  today: number;
  byStatus: Array<{ status: string; count: number }>;
  byService: Array<{ service: string; count: number }>;
}

export interface SearchFilters {
  q?: string;
  service?: string;
  date?: string;
  status?: string;
  start_date?: string;
  end_date?: string;
}

// Get all bookings
export async function getBookings(): Promise<{ bookings: Booking[]; count: number }> {
  try {
    const res = await fetch(`${API_BASE_URL}/bookings`, { headers: getAuthHeaders() });
    
    if (!res.ok) {
      if (res.status === 404) {
        throw new Error('Booking API endpoint not found. Please check if the backend server is running.');
      }
      const errorText = await res.text();
      throw new Error(`HTTP ${res.status}: ${errorText}`);
    }
    
    const data = await res.json();
    return { bookings: data.bookings || [], count: data.count || 0 };
  } catch (error) {
    if (error instanceof TypeError && error.message.includes('fetch')) {
      throw new Error('Cannot connect to backend server. Please make sure the server is running on https://backend.guzekustomz.com');
    }
    throw error;
  }
}

// Get booking by ID
export async function getBookingById(id: number): Promise<Booking> {
  const res = await fetch(`${API_BASE_URL}/bookings/${id}`, { headers: getAuthHeaders() });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Failed to fetch booking');
  return data.booking;
}

// Create new booking
export async function createBooking(booking: Omit<Booking, 'id' | 'created_at' | 'updated_at'>): Promise<Booking> {
  const res = await fetch(`${API_BASE_URL}/bookings`, {
    method: 'POST',
    headers: getAuthHeaders(),
    body: JSON.stringify(booking)
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Failed to create booking');
  return data.booking;
}

// Update booking
export async function updateBooking(id: number, updates: Partial<Booking>): Promise<Booking> {
  const res = await fetch(`${API_BASE_URL}/bookings/${id}`, {
    method: 'PUT',
    headers: getAuthHeaders(),
    body: JSON.stringify(updates)
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Failed to update booking');
  return data.booking;
}

// Delete booking
export async function deleteBooking(id: number): Promise<void> {
  const res = await fetch(`${API_BASE_URL}/bookings/${id}`, {
    method: 'DELETE',
    headers: getAuthHeaders()
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Failed to delete booking');
}

// Search bookings
export async function searchBookings(filters: SearchFilters): Promise<{ bookings: Booking[]; count: number; filters: SearchFilters }> {
  const params = new URLSearchParams();
  if (filters.q) params.append('q', filters.q);
  if (filters.service) params.append('service', filters.service);
  if (filters.date) params.append('date', filters.date);
  if (filters.status) params.append('status', filters.status);
  if (filters.start_date) params.append('start_date', filters.start_date);
  if (filters.end_date) params.append('end_date', filters.end_date);

  const res = await fetch(`${API_BASE_URL}/bookings/search?${params}`, { headers: getAuthHeaders() });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Failed to search bookings');
  return { bookings: data.bookings || [], count: data.count || 0, filters: data.filters };
}

// Get bookings by date range
export async function getBookingsByDateRange(startDate: string, endDate: string): Promise<{ bookings: Booking[]; count: number }> {
  const params = new URLSearchParams({ start_date: startDate, end_date: endDate });
  const res = await fetch(`${API_BASE_URL}/bookings/date-range?${params}`, { headers: getAuthHeaders() });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Failed to fetch bookings by date range');
  return { bookings: data.bookings || [], count: data.count || 0 };
}

// Get available time slots for a date
export async function getAvailableTimeSlots(date: string): Promise<{ available_slots: string[]; booked_slots: string[] }> {
  const res = await fetch(`${API_BASE_URL}/bookings/available-slots/${date}`, { headers: getAuthHeaders() });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Failed to fetch available time slots');
  return { available_slots: data.available_slots || [], booked_slots: data.booked_slots || [] };
}

// Get booking statistics
export async function getBookingStats(): Promise<BookingStats> {
  try {
    const res = await fetch(`${API_BASE_URL}/bookings/stats`, { headers: getAuthHeaders() });
    
    if (!res.ok) {
      if (res.status === 404) {
        throw new Error('Booking stats API endpoint not found. Please check if the backend server is running.');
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

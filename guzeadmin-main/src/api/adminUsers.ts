const API_BASE_URL = 'https://backend.guzekustomz.com/api';

function getAuthHeaders() {
  const token = localStorage.getItem('token');
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (token) headers['Authorization'] = `Bearer ${token}`;
  return headers;
}

function getAuthHeadersNoContentType() {
  const token = localStorage.getItem('token');
  const headers: Record<string, string> = {};
  if (token) headers['Authorization'] = `Bearer ${token}`;
  return headers;
}

export async function adminLogin(email: string, password: string) {
  const res = await fetch(`${API_BASE_URL}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password })
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Login failed');
  if (data.token) localStorage.setItem('token', data.token);
  return data;
}

export async function verifyCurrentUser() {
  const res = await fetch(`${API_BASE_URL}/auth/verify`, { headers: getAuthHeaders() });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Failed to verify token');
  return data.user;
}

export async function listUsers() {
  const res = await fetch(`${API_BASE_URL}/users`, { headers: getAuthHeaders() });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Failed to fetch users');
  return data.users || [];
}

export async function listUsersWithLastLogin() {
  const res = await fetch(`${API_BASE_URL}/users/last-login`, { headers: getAuthHeaders() });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Failed to fetch users with last login data');
  return data.users || [];
}

export async function getUserById(userId: number) {
  const res = await fetch(`${API_BASE_URL}/users/${userId}`, { headers: getAuthHeaders() });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Failed to fetch user');
  return data.user || data;
}

export async function getUserAddresses(userId: number) {
  const res = await fetch(`${API_BASE_URL}/addresses/user/${userId}`, { headers: getAuthHeaders() });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Failed to fetch addresses');
  return data.addresses || [];
}

export async function createUser(user: { name: string; email: string; phone?: string; password: string; role?: string; status?: string; profileImageFile?: File | null; }) {
  // Use multipart because backend expects upload.single('profileImage')
  const form = new FormData();
  form.append('name', user.name);
  form.append('email', user.email);
  if (user.phone) form.append('phone', user.phone);
  form.append('password', user.password);
  if (user.role) form.append('role', user.role);
  if (user.status) form.append('status', user.status);
  if (user.profileImageFile) form.append('profileImage', user.profileImageFile);

  const res = await fetch(`${API_BASE_URL}/users`, {
    method: 'POST',
    headers: getAuthHeadersNoContentType(),
    body: form,
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Failed to create user');
  return data.user || data;
}

export async function updateUser(userId: number, updates: Partial<{ name: string; email: string; phone: string; password: string; role: string; status: string; profileImageFile: File | null; }>) {
  // Support both JSON and multipart depending on presence of file
  if (updates.profileImageFile) {
    const form = new FormData();
    if (updates.name !== undefined) form.append('name', updates.name);
    if (updates.email !== undefined) form.append('email', updates.email);
    if (updates.phone !== undefined) form.append('phone', updates.phone);
    if (updates.password !== undefined) form.append('password', updates.password);
    if (updates.role !== undefined) form.append('role', updates.role);
    if (updates.status !== undefined) form.append('status', updates.status);
    form.append('profileImage', updates.profileImageFile);

    const res = await fetch(`${API_BASE_URL}/users/${userId}`, {
      method: 'PUT',
      headers: getAuthHeadersNoContentType(),
      body: form,
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to update user');
    return data.user || data;
  }

  const res = await fetch(`${API_BASE_URL}/users/${userId}`, {
    method: 'PUT',
    headers: getAuthHeaders(),
    body: JSON.stringify(updates)
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Failed to update user');
  return data.user || data;
}

export async function deleteUser(userId: number) {
  const res = await fetch(`${API_BASE_URL}/users/${userId}`, {
    method: 'DELETE',
    headers: getAuthHeaders()
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Failed to delete user');
  return data;
}

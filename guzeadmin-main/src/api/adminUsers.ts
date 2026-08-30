import { API_BASE_URL } from '../config/api';
import {
  getAuthHeaders,
  getAuthHeadersNoContentType,
  getPendingAdminToken,
  getStoredToken,
  setPendingAdminToken,
  setStoredToken,
  clearPendingAdminToken,
} from '../utils/auth';

async function postJson(url: string, body: Record<string, unknown>) {
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const data = await res.json();
  return { res, data };
}

export async function adminLogin(email: string, password: string) {
  const { res, data } = await postJson(`${API_BASE_URL}/auth/login`, { email, password });
  if (!res.ok) throw new Error(data.error || 'Login failed');

  if (data.needsAdminVerification && data.pendingToken) {
    setStoredToken(null);
    setPendingAdminToken(data.pendingToken);
    return data;
  }

  if (data.token) {
    clearPendingAdminToken();
    setStoredToken(data.token);
  }
  return data;
}

export async function verifyAdminLogin(code: string) {
  const pendingToken = getPendingAdminToken();
  if (!pendingToken) {
    throw new Error('Verification session expired. Please log in again.');
  }

  const payload = { pendingToken, code, verifyCode: code };
  const { res, data } = await postJson(`${API_BASE_URL}/auth/login`, payload);
  if (!res.ok) throw new Error(data.error || 'Verification failed');

  clearPendingAdminToken();
  if (data.token) setStoredToken(data.token);
  return data;
}

export async function resendAdminLoginCode() {
  const pendingToken = getPendingAdminToken();
  if (!pendingToken) {
    throw new Error('Verification session expired. Please log in again.');
  }

  const payload = { pendingToken, resendAdminCode: true };
  const { res, data } = await postJson(`${API_BASE_URL}/auth/login`, payload);
  if (!res.ok) throw new Error(data.error || 'Failed to resend code');
  return data;
}

export async function verifyCurrentUser() {
  if (!getStoredToken()) {
    throw new Error('No valid session token');
  }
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

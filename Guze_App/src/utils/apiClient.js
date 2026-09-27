import { API_BASE_URL } from '../config/api';

export async function parseApiResponse(response) {
  const text = await response.text();
  if (!text) return {};
  try {
    return JSON.parse(text);
  } catch {
    const preview = text.trim().slice(0, 60);
    if (preview.startsWith('<!DOCTYPE') || preview.startsWith('<html')) {
      throw new Error(
        response.status === 404
          ? `API not found at ${API_BASE_URL}.`
          : `Server returned HTML instead of JSON (HTTP ${response.status}).`
      );
    }
    throw new Error(`Invalid server response (HTTP ${response.status}).`);
  }
}

export async function apiFetch(path, options = {}) {
  const url = path.startsWith('http') ? path : `${API_BASE_URL}${path.startsWith('/') ? '' : '/'}${path}`;
  const headers = {
    Accept: 'application/json',
    ...(options.body && !(options.body instanceof FormData)
      ? { 'Content-Type': 'application/json' }
      : {}),
    ...(options.headers || {}),
  };

  const response = await fetch(url, { ...options, headers });
  const data = await parseApiResponse(response);
  return { response, data };
}

export function authHeaders(token) {
  if (!token) return {};
  return { Authorization: `Bearer ${token}` };
}

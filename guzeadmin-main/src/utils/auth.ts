/** Read and normalize JWT from localStorage (strips Bearer prefix, rejects garbage). */
export function getStoredToken(): string | null {
  if (typeof window === 'undefined') return null;

  const raw = localStorage.getItem('token');
  if (!raw) return null;

  const token = raw.trim().replace(/^Bearer\s+/i, '');
  if (!token || token === 'null' || token === 'undefined') {
    localStorage.removeItem('token');
    return null;
  }

  // Basic JWT shape: header.payload.signature
  if (!/^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/.test(token)) {
    localStorage.removeItem('token');
    return null;
  }

  return token;
}

export function setStoredToken(token: string | null | undefined) {
  if (!token) {
    localStorage.removeItem('token');
    return;
  }
  const normalized = String(token).trim().replace(/^Bearer\s+/i, '');
  if (!normalized || normalized === 'null' || normalized === 'undefined') {
    localStorage.removeItem('token');
    return;
  }
  localStorage.setItem('token', normalized);
}

export function getAuthHeaders(includeJson = true): Record<string, string> {
  const headers: Record<string, string> = {};
  if (includeJson) headers['Content-Type'] = 'application/json';
  const token = getStoredToken();
  if (token) headers.Authorization = `Bearer ${token}`;
  return headers;
}

export function getAuthHeadersNoContentType(): Record<string, string> {
  return getAuthHeaders(false);
}

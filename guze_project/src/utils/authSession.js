/** Clear invalid or expired auth data from browser storage. */
export function clearStoredSession() {
  localStorage.removeItem('token');
  localStorage.removeItem('user');
  try {
    window.dispatchEvent(new Event('auth:session-cleared'));
  } catch {}
}

/** Normalize token from storage or auth context (strip Bearer prefix, reject junk). */
export function getStoredAuthToken() {
  if (typeof window === 'undefined') return null;
  const raw = localStorage.getItem('token');
  if (!raw) return null;
  const token = raw.trim().replace(/^Bearer\s+/i, '');
  if (!token || token === 'null' || token === 'undefined') return null;
  return token;
}

/** JSON fetch headers with Bearer token when available. */
export function buildAuthHeaders(extra = {}) {
  const token = getStoredAuthToken();
  return token
    ? { 'Content-Type': 'application/json', Authorization: `Bearer ${token}`, ...extra }
    : { 'Content-Type': 'application/json', ...extra };
}

/** Returns true when the response was 401 and session was cleared. */
export function handleUnauthorizedResponse(response) {
  if (response?.status !== 401) return false;
  clearStoredSession();
  return true;
}

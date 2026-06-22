/** Clear invalid or expired auth data from browser storage. */
export function clearStoredSession() {
  localStorage.removeItem('token');
  localStorage.removeItem('user');
  try {
    window.dispatchEvent(new Event('auth:session-cleared'));
  } catch {}
}

/** Returns true when the response was 401 and session was cleared. */
export function handleUnauthorizedResponse(response) {
  if (response?.status !== 401) return false;
  clearStoredSession();
  return true;
}

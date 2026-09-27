/** Parse JSON bodies; surface HTML/404 instead of "Unexpected token '<'". */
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
          ? `API not found. Ensure the backend is running at ${import.meta.env.VITE_BACKEND_ORIGIN || 'https://b.guzekustomz.com'}.`
          : `Server returned HTML instead of JSON (HTTP ${response.status}).`
      );
    }
    throw new Error(`Invalid server response (HTTP ${response.status}).`);
  }
}

export async function apiFetch(url, options = {}) {
  const response = await fetch(url, options);
  const data = await parseApiResponse(response);
  return { response, data };
}

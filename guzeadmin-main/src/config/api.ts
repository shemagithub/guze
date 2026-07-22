const PRODUCTION_BACKEND = 'https://backend.guzekustomz.com';

function normalizeBackendOrigin(url: string): string {
  const trimmed = String(url).replace(/\/$/, '');
  if (trimmed.includes('backend.guzekustomz.com') && trimmed.startsWith('http://')) {
    return trimmed.replace(/^http:\/\//i, 'https://');
  }
  return trimmed;
}

const isDev = import.meta.env.DEV;

const backendOrigin = normalizeBackendOrigin(
  import.meta.env.VITE_BACKEND_ORIGIN ?? (isDev ? '' : PRODUCTION_BACKEND)
);

export const BACKEND_ORIGIN = backendOrigin || PRODUCTION_BACKEND;

/** In dev, use Vite proxy `/api` to avoid CORS when calling production backend. */
export const API_BASE_URL = isDev
  ? import.meta.env.VITE_API_BASE_URL || '/api'
  : import.meta.env.VITE_API_BASE_URL ?? `${BACKEND_ORIGIN}/api`;

export function mediaUrl(path?: string | null): string | undefined {
  if (!path) return undefined;
  const url = String(path).trim();
  if (!url) return undefined;
  if (url.startsWith('http://') || url.startsWith('https://') || url.startsWith('data:')) {
    return url;
  }
  if (url.startsWith('/')) return `${BACKEND_ORIGIN}${url}`;
  return `${BACKEND_ORIGIN}/${url}`;
}

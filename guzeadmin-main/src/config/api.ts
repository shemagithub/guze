const PRODUCTION_BACKEND = 'https://b.guzekustomz.com';

function normalizeBackendOrigin(url: string): string {
  const trimmed = String(url).replace(/\/$/, '');
  if (trimmed.startsWith('http://') && /guzekustomz\.com/i.test(trimmed)) {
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

const assetBase = (path: string) =>
  `${BACKEND_ORIGIN}/${path}/`.replace(/([^:])\/{2,}/g, '$1/');

export const PRODUCT_IMAGE_BASE = assetBase('productImage');
export const GALLERY_IMAGE_BASE = assetBase('galleryImage');
export const HERO_IMAGE_BASE = assetBase('heroImage');
export const PROFILE_IMAGE_BASE = assetBase('profileImage');
export const CUSTOM_ORDER_IMAGE_BASE = assetBase('customOrderImage');
export const LOGO_IMAGE_BASE = assetBase('logoImage');
export const MEMBER_IMAGE_BASE = assetBase('memberImage');
export const REVIEW_IMAGE_BASE = assetBase('reviewImage');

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

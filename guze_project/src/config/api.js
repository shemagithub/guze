/**
 * API base URLs.
 * Dev (Vite): browser calls `/api` → Vite proxy (see vite.config.js).
 * Prod: https://b.guzekustomz.com
 */
const PRODUCTION_BACKEND = 'https://b.guzekustomz.com';

/** cPanel redirects HTTP→HTTPS; keep API/image origins on HTTPS to avoid POST→GET redirects. */
function normalizeBackendOrigin(url) {
  if (!url) return '';
  const trimmed = String(url).replace(/\/$/, '');
  if (trimmed.startsWith('http://') && /guzekustomz\.com/i.test(trimmed)) {
    return trimmed.replace(/^http:\/\//i, 'https://');
  }
  return trimmed;
}

const isDev = import.meta.env.DEV;

const backendOrigin = normalizeBackendOrigin(
  import.meta.env.VITE_BACKEND_ORIGIN ??
    (isDev ? '' : PRODUCTION_BACKEND)
);

export const BACKEND_ORIGIN = backendOrigin || PRODUCTION_BACKEND;

/** In dev, always use the Vite proxy path unless explicitly overridden. */
export const API_BASE_URL = isDev
  ? import.meta.env.VITE_API_BASE_URL || '/api'
  : import.meta.env.VITE_API_BASE_URL ?? `${BACKEND_ORIGIN}/api`;

const assetBase = (path) => {
  // Dev: relative paths so Vite proxy serves images from b.guzekustomz.com
  const origin = isDev ? '' : (backendOrigin || BACKEND_ORIGIN);
  return `${origin}/${path}/`.replace(/([^:])\/{2,}/g, '$1/');
};

export const PRODUCT_IMAGE_BASE = assetBase('productImage');
/** @deprecated use PRODUCT_IMAGE_BASE */
export const IMAGE_BASE = PRODUCT_IMAGE_BASE;
export const GALLERY_IMAGE_BASE = assetBase('galleryImage');
export const HERO_IMAGE_BASE = assetBase('heroImage');
export const PROFILE_IMAGE_BASE = assetBase('profileImage');

export const productImageUrl = (filename) => {
  if (!filename) return '';
  if (String(filename).startsWith('http')) return filename;
  return `${PRODUCT_IMAGE_BASE}${filename}`;
};

export const galleryImageUrl = (filename) => {
  if (!filename) return '';
  if (String(filename).startsWith('http')) return filename;
  return `${GALLERY_IMAGE_BASE}${filename}`;
};

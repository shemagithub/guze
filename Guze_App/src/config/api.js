/**
 * Matches guze_project/src/config/api.js — production backend.
 * Override with EXPO_PUBLIC_BACKEND_URL if needed.
 */
const PRODUCTION_BACKEND = 'https://b.guzekustomz.com';

function normalizeBackendOrigin(url) {
  if (!url) return '';
  const trimmed = String(url).replace(/\/$/, '');
  if (trimmed.startsWith('http://') && /guzekustomz\.com/i.test(trimmed)) {
    return trimmed.replace(/^http:\/\//i, 'https://');
  }
  return trimmed;
}

export const BACKEND_ORIGIN = normalizeBackendOrigin(
  process.env.EXPO_PUBLIC_BACKEND_URL || PRODUCTION_BACKEND
);

export const API_BASE_URL = `${BACKEND_ORIGIN}/api`;

export const PRODUCT_IMAGE_BASE = `${BACKEND_ORIGIN}/productImage/`;
export const GALLERY_IMAGE_BASE = `${BACKEND_ORIGIN}/galleryImage/`;
export const HERO_IMAGE_BASE = `${BACKEND_ORIGIN}/heroImage/`;
export const PROFILE_IMAGE_BASE = `${BACKEND_ORIGIN}/profileImage/`;

export function productImageUrl(filename) {
  if (!filename) return '';
  if (String(filename).startsWith('http')) return String(filename);
  return `${PRODUCT_IMAGE_BASE}${filename}`;
}

export function galleryImageUrl(filename) {
  if (!filename) return '';
  if (String(filename).startsWith('http')) return String(filename);
  return `${GALLERY_IMAGE_BASE}${filename}`;
}

export function heroImageUrl(filename) {
  if (!filename) return '';
  if (String(filename).startsWith('http')) return String(filename);
  return `${HERO_IMAGE_BASE}${filename}`;
}

export function profileImageUrl(filename) {
  if (!filename) return '';
  if (String(filename).startsWith('http')) return String(filename);
  return `${PROFILE_IMAGE_BASE}${filename}`;
}

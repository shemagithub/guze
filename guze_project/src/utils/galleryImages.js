import { API_BASE_URL, PRODUCT_IMAGE_BASE, GALLERY_IMAGE_BASE, HERO_IMAGE_BASE, BACKEND_ORIGIN } from '~config/api';
const DEFAULT_IMAGE_BASE = GALLERY_IMAGE_BASE;

export const isAbsoluteUrl = (url) => /^(?:[a-z]+:)?\/\//i.test(url || '');

export const joinGalleryUrl = (base, path) => {
  if (!path) return '';
  if (isAbsoluteUrl(path)) return path;
  const effectiveBase = base || DEFAULT_IMAGE_BASE;
  const trimmedBase = effectiveBase.endsWith('/') ? effectiveBase.slice(0, -1) : effectiveBase;
  const trimmedPath = path.startsWith('/') ? path.slice(1) : path;
  return `${trimmedBase}/${trimmedPath}`;
};

export const extractGalleryImageUrls = (item) => {
  if (!item) return [];
  const base = item.imageBase || DEFAULT_IMAGE_BASE;
  let candidates = [];

  if (Array.isArray(item.images) && item.images.length > 0) {
    candidates = item.images.map((img) => {
      if (typeof img === 'string') return img;
      if (img && typeof img === 'object') return img.url || img.src || img.path || '';
      return '';
    });
  } else {
    const keys = [
      'frontimage', 'mainImage', 'image', 'thumbnail', 'cover',
      'image1', 'image2', 'image3', 'image4', 'image5',
    ];
    candidates = keys.map((k) => item[k]).filter(Boolean);
  }

  return Array.from(new Set(candidates.map((u) => joinGalleryUrl(base, u)).filter(Boolean)));
};

export { DEFAULT_IMAGE_BASE };

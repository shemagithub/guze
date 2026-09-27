// Image utility functions for product and gallery images

import { BACKEND_ORIGIN } from '../config/api';

export const BACKEND_URL = BACKEND_ORIGIN;

/** Bust browser/CDN cache after upload while keeping stable URLs. */
function withCacheBust(
  url: string,
  cacheKey?: string | number | null
): string {
  if (!cacheKey) return url;
  const sep = url.includes('?') ? '&' : '?';
  return `${url}${sep}v=${encodeURIComponent(String(cacheKey))}`;
}

/**
 * Constructs the full URL for a product image
 * @param filename - The image filename from the database
 * @param cacheKey - Optional version (updated_at / id) to force refresh after upload
 */
export const getProductImageUrl = (
  filename: string | null | undefined,
  cacheKey?: string | number | null
): string | null => {
  if (!filename) return null;

  const cleanFilename = filename.replace(/^\/+/, '');
  return withCacheBust(`${BACKEND_URL}/productImage/${cleanFilename}`, cacheKey ?? cleanFilename);
};

/**
 * Constructs the full URL for a gallery image
 * @param filename - The image filename from the database
 * @param cacheKey - Optional version (updated_at / id) to force refresh after upload
 */
export const getGalleryImageUrl = (
  filename: string | null | undefined,
  cacheKey?: string | number | null
): string | null => {
  if (!filename) return null;

  const cleanFilename = filename.replace(/^\/+/, '');
  return withCacheBust(`${BACKEND_URL}/galleryImage/${cleanFilename}`, cacheKey ?? cleanFilename);
};

/**
 * Checks if an image URL is valid
 * @param url - The image URL to validate
 * @returns True if the URL is valid
 */
export const isValidImageUrl = (url: string): boolean => {
  try {
    const urlObj = new URL(url);
    return urlObj.protocol === 'http:' || urlObj.protocol === 'https:';
  } catch {
    return false;
  }
};

/**
 * Gets a placeholder image URL for products without images
 * @returns A placeholder image URL
 */
export const getPlaceholderImageUrl = (): string => {
  // You can use a service like placeholder.com or create your own placeholder
  return 'https://via.placeholder.com/150x150?text=No+Image';
};

/**
 * Formats image size for display (e.g., "2.5 MB")
 * @param bytes - File size in bytes
 * @returns Formatted size string
 */
export const formatImageSize = (bytes: number): string => {
  if (bytes === 0) return '0 Bytes';
  
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
};

/**
 * Validates image file type
 * @param file - The file to validate
 * @returns True if the file is a valid image
 */
export const isValidImageFile = (file: File): boolean => {
  const validTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp'];
  return validTypes.includes(file.type);
};

/**
 * Validates image file size
 * @param file - The file to validate
 * @param maxSizeMB - Maximum size in MB (default: 5)
 * @returns True if the file size is valid
 */
export const isValidImageSize = (file: File, maxSizeMB: number = 5): boolean => {
  const maxSizeBytes = maxSizeMB * 1024 * 1024;
  return file.size <= maxSizeBytes;
};

/**
 * Creates a thumbnail URL for an image
 * @param filename - The original image filename
 * @param width - Thumbnail width
 * @param height - Thumbnail height
 * @returns Thumbnail URL (if your backend supports it)
 */
export const getThumbnailUrl = (filename: string, width: number = 150, height: number = 150): string => {
  // This is a placeholder - implement based on your backend thumbnail service
  // For now, return the original image URL
  return getProductImageUrl(filename) || getPlaceholderImageUrl();
}; 
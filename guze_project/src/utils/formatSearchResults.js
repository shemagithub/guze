import { IMAGE_BASE, productImageUrl } from '~config/api';
import { extractGalleryImageUrls } from '~utils/galleryImages';

export function getProductSearchImage(item) {
  if (!item?.frontimage) return null;
  return productImageUrl(item.frontimage) || `${IMAGE_BASE}${item.frontimage}`;
}

export function getGallerySearchImage(item) {
  const urls = extractGalleryImageUrls(item);
  return urls[0] || null;
}

export function formatSearchResults(products = [], galleryItems = []) {
  return {
    products: products.map((item) => ({
      id: item.id,
      type: 'product',
      title: item.title || 'Product',
      description: item.description || item.details || '',
      price: item.price,
      image: getProductSearchImage(item),
      category: 'Store',
    })),
    gallery: galleryItems.map((item) => ({
      id: item.id,
      type: 'gallery',
      title: item.title || 'Artwork',
      description: item.description || item.medium_description || '',
      price: item.price,
      image: getGallerySearchImage(item),
      artist: item.artist,
      category: 'Art Gallery',
    })),
  };
}

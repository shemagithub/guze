import { API_BASE_URL, mediaUrl } from '../config/api';
import { getAuthHeaders, getAuthHeadersNoContentType } from '../utils/auth';

export type ProductRatingRow = {
  id: number;
  user_id: number;
  product_id: number | null;
  rating: number;
  comment?: string | null;
  review_image?: string | null;
  custom_title?: string | null;
  reviewer_name?: string | null;
  created_at: string;
  updated_at: string;
  title?: string | null;
  price?: number | null;
  frontimage?: string | null;
  material?: string | null;
  size?: string | null;
  name?: string | null;
  email?: string | null;
};

export type AdminReviewInput = {
  productId?: number | null;
  customTitle?: string;
  reviewerName?: string;
  rating: number;
  comment?: string;
  reviewImage?: File | null;
  linkToProduct?: boolean;
};

export function reviewImageUrl(filename?: string | null) {
  if (!filename) return undefined;
  return mediaUrl(`/reviewImage/${filename}`);
}

export function ratingDisplayTitle(row: ProductRatingRow) {
  return row.title || row.custom_title || (row.product_id ? `Product #${row.product_id}` : 'Custom review');
}

export function ratingDisplayImage(row: ProductRatingRow) {
  if (row.review_image) return reviewImageUrl(row.review_image);
  if (row.frontimage) return mediaUrl(`/productImage/${row.frontimage}`);
  return undefined;
}

export async function fetchAllRatings() {
  const res = await fetch(`${API_BASE_URL}/products/ratings`, {
    headers: getAuthHeaders(false),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Failed to fetch ratings');
  return (data.ratings || []) as ProductRatingRow[];
}

function buildAdminReviewForm(input: AdminReviewInput) {
  const form = new FormData();
  if (input.linkToProduct && input.productId) {
    form.append('productId', String(input.productId));
  } else {
    form.append('productId', '');
  }
  if (!input.linkToProduct && input.customTitle?.trim()) {
    form.append('customTitle', input.customTitle.trim());
  }
  if (input.reviewerName?.trim()) form.append('reviewerName', input.reviewerName.trim());
  form.append('rating', String(input.rating));
  if (input.comment?.trim()) form.append('comment', input.comment.trim());
  if (input.reviewImage) form.append('reviewImage', input.reviewImage);
  return form;
}

export async function createAdminReview(input: AdminReviewInput) {
  const res = await fetch(`${API_BASE_URL}/products/ratings/admin`, {
    method: 'POST',
    headers: getAuthHeadersNoContentType(),
    body: buildAdminReviewForm(input),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || data.message || 'Failed to save review');
  return data;
}

export async function updateAdminReview(id: number, input: AdminReviewInput) {
  const res = await fetch(`${API_BASE_URL}/products/ratings/${id}`, {
    method: 'PUT',
    headers: getAuthHeadersNoContentType(),
    body: buildAdminReviewForm(input),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || data.message || 'Failed to update review');
  return data;
}

export async function submitProductRating(productId: number, rating: number, comment?: string) {
  const res = await fetch(`${API_BASE_URL}/products/${productId}/ratings`, {
    method: 'POST',
    headers: getAuthHeaders(),
    body: JSON.stringify({
      rating,
      comment: comment?.trim() || undefined,
    }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || data.message || 'Failed to save review');
  return data;
}

export async function deleteProductRating(id: number) {
  const res = await fetch(`${API_BASE_URL}/products/ratings/${id}`, {
    method: 'DELETE',
    headers: getAuthHeaders(false),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'Failed to delete rating');
  return data;
}

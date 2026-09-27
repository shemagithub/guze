import { API_BASE_URL } from '../config/api';
import { getAuthHeaders } from '../utils/auth';

export type ReviewRequest = {
  id: number;
  recipientName?: string | null;
  recipientEmail?: string | null;
  personalMessage?: string | null;
  productId?: number | null;
  productTitle?: string | null;
  customTitle?: string | null;
  status: 'pending' | 'completed' | 'expired' | 'revoked' | string;
  ratingId?: number | null;
  expiresAt?: string | null;
  completedAt?: string | null;
  createdAt?: string;
  inviteUrl: string;
  token?: string;
};

export type CreateReviewRequestInput = {
  recipientName?: string;
  recipientEmail?: string;
  personalMessage?: string;
  productId?: number | null;
  customTitle?: string;
  sendEmail?: boolean;
  expiresInDays?: number;
};

export async function createReviewRequest(input: CreateReviewRequestInput) {
  const res = await fetch(`${API_BASE_URL}/review-requests`, {
    method: 'POST',
    headers: getAuthHeaders(),
    body: JSON.stringify(input),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.message || data.error || 'Failed to create invite');
  return data as {
    success: boolean;
    message: string;
    request: ReviewRequest;
    inviteUrl: string;
    emailSent?: boolean;
    emailError?: string | null;
  };
}

export async function fetchReviewRequests(status?: string) {
  const qs = status ? `?status=${encodeURIComponent(status)}` : '';
  const res = await fetch(`${API_BASE_URL}/review-requests${qs}`, {
    headers: getAuthHeaders(false),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.message || 'Failed to load invites');
  return (data.requests || []) as ReviewRequest[];
}

export async function revokeReviewRequest(id: number) {
  const res = await fetch(`${API_BASE_URL}/review-requests/${id}/revoke`, {
    method: 'POST',
    headers: getAuthHeaders(false),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.message || 'Failed to revoke invite');
  return data;
}

export async function resendReviewRequestEmail(id: number) {
  const res = await fetch(`${API_BASE_URL}/review-requests/${id}/resend`, {
    method: 'POST',
    headers: getAuthHeaders(false),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.message || 'Failed to resend email');
  return data;
}

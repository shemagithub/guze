import { API_BASE_URL } from '~config/api';
import { apiFetch } from '~utils/apiClient';

export async function fetchDeliveryFeeQuote({ country, countryCode, subtotal }) {
  const params = new URLSearchParams({ subtotal: String(subtotal || 0) });
  if (countryCode) params.append('countryCode', countryCode);
  if (country) params.append('country', country);

  const { response, data } = await apiFetch(
    `${API_BASE_URL}/delivery-fees/quote?${params.toString()}`
  );

  if (!response.ok || !data?.success) {
    throw new Error(data?.message || 'Failed to fetch delivery fee');
  }

  return data.data;
}

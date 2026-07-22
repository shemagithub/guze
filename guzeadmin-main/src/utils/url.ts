import { BACKEND_ORIGIN } from '../config/api';

export function toAbsoluteMediaUrl(input?: string | null): string | undefined {
  if (!input) return undefined;
  const url = String(input).trim();
  if (!url) return undefined;
  if (url.startsWith('http://') || url.startsWith('https://') || url.startsWith('data:')) return url;
  if (url.startsWith('/')) return `${BACKEND_ORIGIN}${url}`;
  if (url.startsWith('logoImage/') || url.startsWith('profileImage/') || url.startsWith('memberImage/')) {
    return `${BACKEND_ORIGIN}/${url}`;
  }
  return url;
}



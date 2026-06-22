export function toAbsoluteMediaUrl(input?: string | null): string | undefined {
  if (!input) return undefined;
  const url = String(input).trim();
  if (!url) return undefined;
  if (url.startsWith('http://') || url.startsWith('https://') || url.startsWith('data:')) return url;
  if (url.startsWith('/')) return `https://backend.guzekustomz.com${url}`;
  // Handle paths missing leading slash like "logoImage/...", "profileImage/...", "memberImage/..."
  if (url.startsWith('logoImage/') || url.startsWith('profileImage/') || url.startsWith('memberImage/')) {
    return `https://backend.guzekustomz.com/${url}`;
  }
  return url;
}



const DEFAULT_EMAIL = 'support@guzekustomz.com';
const DEFAULT_HOST = 'guzekustomz.com';

export function getSmtpConfig() {
  const port = Number(process.env.EMAIL_PORT || 465);
  return {
    host: process.env.EMAIL_HOST || DEFAULT_HOST,
    port,
    secure: port === 465 || String(process.env.EMAIL_SECURE || '').toLowerCase() === 'true',
    auth: {
      user: process.env.EMAIL_USER || DEFAULT_EMAIL,
      pass: process.env.EMAIL_PASSWORD || '',
    },
  };
}

export function getImapConfig() {
  return {
    host: process.env.IMAP_HOST || process.env.EMAIL_HOST || DEFAULT_HOST,
    port: Number(process.env.IMAP_PORT || 993),
    secure: String(process.env.IMAP_SECURE || 'true').toLowerCase() !== 'false',
    auth: {
      user: process.env.EMAIL_USER || DEFAULT_EMAIL,
      pass: process.env.EMAIL_PASSWORD || '',
    },
  };
}

export const MAIL_FROM =
  process.env.MAIL_FROM || process.env.EMAIL_USER || DEFAULT_EMAIL;

export const ADMIN_EMAIL =
  process.env.ADMIN_EMAIL || process.env.EMAIL_USER || DEFAULT_EMAIL;

/** Always CC company inbox on admin/ops notifications */
export const COMPANY_NOTIFY_EMAIL = 'guzekustomz@gmail.com';

/**
 * Recipients for company notification emails (orders, bookings, custom orders, returns, contacts).
 * Includes ADMIN_EMAIL + guzekustomz@gmail.com, plus optional ADMIN_NOTIFY_EMAILS (comma-separated).
 */
export function getAdminNotificationEmails() {
  const extras = String(process.env.ADMIN_NOTIFY_EMAILS || '')
    .split(',')
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);

  const list = [
    ADMIN_EMAIL,
    COMPANY_NOTIFY_EMAIL,
    ...extras,
  ]
    .map((e) => String(e || '').trim().toLowerCase())
    .filter(Boolean);

  return [...new Set(list)].join(', ');
}

export function getMailFromHeader(displayName = 'Guze Kustomz') {
  return `"${displayName}" <${MAIL_FROM}>`;
}

export function assertMailCredentials() {
  const { auth } = getSmtpConfig();
  if (!auth.user || !auth.pass) {
    throw new Error('Email credentials are not configured. Set EMAIL_USER and EMAIL_PASSWORD.');
  }
}

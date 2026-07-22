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

export function getMailFromHeader(displayName = 'Guze Kustomz') {
  return `"${displayName}" <${MAIL_FROM}>`;
}

export function assertMailCredentials() {
  const { auth } = getSmtpConfig();
  if (!auth.user || !auth.pass) {
    throw new Error('Email credentials are not configured. Set EMAIL_USER and EMAIL_PASSWORD.');
  }
}

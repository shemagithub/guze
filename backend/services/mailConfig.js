import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import fs from 'fs';

/** Prefer backend-local .env (cPanel cwd can differ). */
try {
  const dir = path.dirname(fileURLToPath(import.meta.url));
  const candidates = [path.join(dir, '..', '.env'), path.join(process.cwd(), '.env')];
  for (const envPath of candidates) {
    if (fs.existsSync(envPath)) {
      dotenv.config({ path: envPath });
      break;
    }
  }
} catch {
  dotenv.config();
}

const DEFAULT_EMAIL = 'info@guzekustomz.com';
const DEFAULT_HOST = 'guzekustomz.com';

/** cPanel Secure SSL/TLS — SMTP 465, IMAP 993 (see backend/.env.example). */
function getMailPassword() {
  return process.env.EMAIL_PASSWORD || process.env.EMAIL_PASS || '';
}

function getMailUser() {
  return process.env.EMAIL_USER || DEFAULT_EMAIL;
}

function getMailHost() {
  return process.env.EMAIL_HOST || DEFAULT_HOST;
}

export function getSmtpConfig() {
  const host = getMailHost();
  const port = Number(process.env.EMAIL_PORT || 465);
  const secure =
    port === 465 || String(process.env.EMAIL_SECURE || 'true').toLowerCase() === 'true';

  return {
    host,
    port,
    secure,
    auth: {
      user: getMailUser(),
      pass: getMailPassword(),
    },
    connectionTimeout: 30000,
    greetingTimeout: 30000,
    socketTimeout: 60000,
    tls: {
      servername: host,
      minVersion: 'TLSv1.2',
    },
  };
}

export function getImapConfig(overrides = {}) {
  const host = overrides.host || process.env.IMAP_HOST || getMailHost();
  const port = Number(overrides.port || process.env.IMAP_PORT || 993);
  const isLocal = host === 'localhost' || host === '127.0.0.1';
  const rejectUnauthorized =
    overrides.rejectUnauthorized != null
      ? Boolean(overrides.rejectUnauthorized)
      : isLocal
        ? false
        : String(process.env.IMAP_TLS_REJECT_UNAUTHORIZED || 'true').toLowerCase() !== 'false';

  return {
    host,
    port,
    secure: String(process.env.IMAP_SECURE || 'true').toLowerCase() !== 'false',
    auth: {
      user: getMailUser(),
      pass: getMailPassword(),
    },
    logger: false,
    emitLogs: false,
    connectionTimeout: 20000,
    greetingTimeout: 20000,
    socketTimeout: 60000,
    tls: {
      servername: isLocal ? getMailHost() : host,
      minVersion: 'TLSv1.2',
      rejectUnauthorized,
    },
  };
}

export const MAIL_FROM =
  process.env.MAIL_FROM || process.env.EMAIL_USER || DEFAULT_EMAIL;

/** Order/booking/contact ops notifications (not the SMTP mailbox) */
export const ADMIN_EMAIL =
  process.env.ADMIN_EMAIL || 'guzekustomz@gmail.com';

/** Admin panel login verification code recipient */
export const ADMIN_LOGIN_VERIFY_EMAIL =
  process.env.ADMIN_LOGIN_VERIFY_EMAIL || 'rhemankunda@gmail.com';

/**
 * Recipients for company notification emails (orders, bookings, custom orders, returns, contacts).
 * Always includes ADMIN_EMAIL (Gmail) + domain mailbox (info@) so alerts are not lost to spam.
 * Optional ADMIN_NOTIFY_EMAILS (comma-separated).
 */
export function getAdminNotificationEmails() {
  const extras = String(process.env.ADMIN_NOTIFY_EMAILS || '')
    .split(',')
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);

  const domainInbox = String(MAIL_FROM || DEFAULT_EMAIL).trim().toLowerCase();

  const list = [ADMIN_EMAIL, domainInbox, ...extras]
    .map((e) => String(e || '').trim().toLowerCase())
    .filter(Boolean);

  return [...new Set(list)].join(', ');
}

/** Consistent branded From — never rotate display names (spam signal). */
export function getMailFromHeader(displayName = 'Guze Kustomz') {
  const name = String(displayName || 'Guze Kustomz')
    .replace(/"/g, '')
    .trim() || 'Guze Kustomz';
  return `"${name}" <${MAIL_FROM}>`;
}

/** Strip emoji / decorative symbols that push Gmail toward spam. */
export function sanitizeEmailSubject(subject) {
  return String(subject || '')
    .replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE00}-\u{FE0F}\u{200D}]/gu, '')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

/** Plain-text alternative from HTML (multipart improves inbox placement). */
export function htmlToPlainText(html) {
  return String(html || '')
    .replace(/<style[\s\S]*?<\/style>/gi, '')
    .replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/p>/gi, '\n\n')
    .replace(/<\/div>/gi, '\n')
    .replace(/<\/tr>/gi, '\n')
    .replace(/<\/h[1-6]>/gi, '\n\n')
    .replace(/<li[^>]*>/gi, '• ')
    .replace(/<\/li>/gi, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function splitAddresses(value) {
  if (!value) return [];
  if (Array.isArray(value)) {
    return value.flatMap((v) => splitAddresses(v));
  }
  return String(value)
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
}

/**
 * Shared outbound mail options for Gmail/inbox deliverability:
 * aligned From/envelope, Reply-To, Message-ID @ domain, text+html, clean subject.
 */
export function buildDeliverableMailOptions(mailOptions = {}) {
  const authUser = getMailUser();
  const fromHeader = getMailFromHeader('Guze Kustomz');
  const subject = sanitizeEmailSubject(mailOptions.subject);
  const html = mailOptions.html;
  const text =
    mailOptions.text ||
    (html ? htmlToPlainText(html) : undefined) ||
    subject ||
    'Message from Guze Kustomz';

  const envelopeTo = [
    ...splitAddresses(mailOptions.to),
    ...splitAddresses(mailOptions.cc),
    ...splitAddresses(mailOptions.bcc),
  ];

  const messageId =
    mailOptions.messageId ||
    `<guze.${Date.now()}.${Math.random().toString(36).slice(2, 10)}@guzekustomz.com>`;

  return {
    ...mailOptions,
    from: fromHeader,
    subject,
    text,
    html,
    replyTo: mailOptions.replyTo || authUser,
    messageId,
    envelope: {
      from: authUser,
      to: envelopeTo.length ? envelopeTo : splitAddresses(mailOptions.to),
    },
    headers: {
      'X-Mailer': 'Guze Kustomz',
      'X-Auto-Response-Suppress': 'OOF, AutoReply',
      ...(mailOptions.headers || {}),
    },
  };
}

export function assertMailCredentials() {
  const { auth } = getSmtpConfig();
  if (!auth.user || !auth.pass) {
    throw new Error('Email credentials are not configured. Set EMAIL_USER and EMAIL_PASSWORD.');
  }
}

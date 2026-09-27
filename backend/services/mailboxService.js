import { createRequire } from 'module';
import nodemailer from 'nodemailer';
import MailComposer from 'nodemailer/lib/mail-composer/index.js';
import {
  assertMailCredentials,
  buildDeliverableMailOptions,
  getImapConfig,
  getMailFromHeader,
  getSmtpConfig,
  MAIL_FROM,
} from './mailConfig.js';

// imapflow / mailparser are CommonJS. createRequire avoids ESM interop
// bugs on cPanel ("ImapFlow is not a constructor").
const require = createRequire(import.meta.url);

let smtpTransporter = null;
let imapDeps = null;

function loadImapDeps() {
  if (imapDeps) return imapDeps;
  try {
    const imapflow = require('imapflow');
    const mailparser = require('mailparser');
    const ImapFlow =
      imapflow?.ImapFlow ||
      imapflow?.default?.ImapFlow ||
      (typeof imapflow === 'function' ? imapflow : null) ||
      (typeof imapflow?.default === 'function' ? imapflow.default : null);
    const simpleParser =
      mailparser?.simpleParser ||
      mailparser?.default?.simpleParser ||
      null;

    if (typeof ImapFlow !== 'function') {
      throw new Error(
        'imapflow loaded but ImapFlow is not a constructor — reinstall: npm install imapflow@^1.4.3'
      );
    }
    if (typeof simpleParser !== 'function') {
      throw new Error(
        'mailparser loaded but simpleParser is missing — reinstall: npm install mailparser'
      );
    }

    imapDeps = { ImapFlow, simpleParser };
    return imapDeps;
  } catch (error) {
    imapDeps = null;
    throw new Error(
      `Mailbox packages missing or broken. On the server run: npm install imapflow mailparser. (${error.message})`
    );
  }
}

function getTransporter() {
  assertMailCredentials();
  if (!smtpTransporter) {
    smtpTransporter = nodemailer.createTransport(getSmtpConfig());
  }
  return smtpTransporter;
}

async function withImapClient(fn) {
  assertMailCredentials();
  const { ImapFlow } = loadImapDeps();

  const primaryHost = process.env.IMAP_HOST || process.env.EMAIL_HOST || 'guzekustomz.com';
  // On cPanel, IMAP via localhost is often more reliable than the public hostname.
  const hostsToTry = [...new Set([primaryHost, 'localhost', '127.0.0.1'].filter(Boolean))];

  let lastError = null;
  for (const host of hostsToTry) {
    const isLocal = host === 'localhost' || host === '127.0.0.1';
    const client = new ImapFlow(
      getImapConfig({
        host,
        rejectUnauthorized: isLocal ? false : undefined,
      })
    );

    try {
      await client.connect();
      try {
        return await fn(client);
      } finally {
        try {
          await client.logout();
        } catch {
          // ignore logout errors
        }
      }
    } catch (error) {
      lastError = error;
      try {
        client.close().catch(() => {});
      } catch {
        // ignore
      }
      console.warn(`[mailbox] IMAP connect failed via ${host}:`, error.message);
    }
  }

  const detail = lastError?.message || 'unknown error';
  throw new Error(
    `Could not connect to IMAP (${detail}). On cPanel set IMAP_HOST=localhost in .env (same server as mail) and confirm EMAIL_USER / EMAIL_PASSWORD are the email account password, then Restart the Node app.`
  );
}

function formatAddressList(list = []) {
  return list
    .map((entry) => {
      if (!entry) return '';
      if (typeof entry === 'string') return entry;
      if (entry.address) {
        return entry.name ? `${entry.name} <${entry.address}>` : entry.address;
      }
      return '';
    })
    .filter(Boolean)
    .join(', ');
}

function summarizeMessage(msg) {
  const envelope = msg.envelope || {};
  const from = formatAddressList(envelope.from || []);
  const to = formatAddressList(envelope.to || []);
  const flags = msg.flags || new Set();
  return {
    uid: msg.uid,
    seq: msg.seq,
    subject: envelope.subject || '(No subject)',
    from,
    to,
    date: envelope.date ? new Date(envelope.date).toISOString() : null,
    seen: flags.has('\\Seen'),
    flagged: flags.has('\\Flagged'),
    answered: flags.has('\\Answered'),
    messageId: envelope.messageId || null,
  };
}

export async function testMailboxConnection() {
  await withImapClient(async (client) => {
    await client.status('INBOX', { messages: true, unseen: true });
  });
  const transporter = getTransporter();
  try {
    await transporter.verify();
  } catch (error) {
    console.warn('[mailbox] SMTP verify failed (IMAP OK):', error.message);
  }
  return {
    imap: process.env.IMAP_HOST || getImapConfig().host,
    smtp: getSmtpConfig().host,
    user: getSmtpConfig().auth.user,
  };
}

export async function listMailboxFolders() {
  return withImapClient(async (client) => {
    const folders = [];
    const list = await client.list();
    for (const entry of list) {
      let status = null;
      try {
        status = await client.status(entry.path, { messages: true, unseen: true });
      } catch {
        status = null;
      }
      folders.push({
        path: entry.path,
        name: entry.name,
        specialUse: entry.specialUse || null,
        messages: status?.messages ?? null,
        unseen: status?.unseen ?? null,
      });
    }
    return folders;
  });
}

export async function listMessages({ folder = 'INBOX', page = 1, limit = 25, search = '' } = {}) {
  return withImapClient(async (client) => {
    const mailbox = await client.mailboxOpen(folder);
    const total = mailbox.exists || 0;
    if (total === 0) {
      return { folder, page, limit, total: 0, messages: [] };
    }

    const safeLimit = Math.min(Math.max(Number(limit) || 25, 1), 100);
    const safePage = Math.max(Number(page) || 1, 1);
    const offset = (safePage - 1) * safeLimit;
    const endSeq = Math.max(total - offset, 1);
    const startSeq = Math.max(endSeq - safeLimit + 1, 1);

    const query = String(search || '').trim().toLowerCase();
    const fetched = [];

    for await (const msg of client.fetch(`${startSeq}:${endSeq}`, {
      uid: true,
      envelope: true,
      flags: true,
      internalDate: true,
    })) {
      fetched.push(summarizeMessage(msg));
    }

    fetched.sort((a, b) => {
      const aTime = a.date ? new Date(a.date).getTime() : 0;
      const bTime = b.date ? new Date(b.date).getTime() : 0;
      return bTime - aTime;
    });

    const messages = query
      ? fetched.filter((item) => {
          const haystack = `${item.subject} ${item.from} ${item.to}`.toLowerCase();
          return haystack.includes(query);
        })
      : fetched;

    return {
      folder,
      page: safePage,
      limit: safeLimit,
      total,
      messages,
    };
  });
}

export async function getMessageByUid({ folder = 'INBOX', uid } = {}) {
  const numericUid = Number(uid);
  if (!numericUid) throw new Error('Valid message uid is required');

  return withImapClient(async (client) => {
    await client.mailboxOpen(folder);
    const msg = await client.fetchOne(String(numericUid), { source: true, flags: true, envelope: true }, { uid: true });
    if (!msg) throw new Error('Message not found');

    const { simpleParser } = loadImapDeps();
    const parsed = await simpleParser(msg.source);
    const summary = summarizeMessage(msg);

    try {
      await client.messageFlagsAdd(String(numericUid), ['\\Seen'], { uid: true });
    } catch {
      // non-fatal
    }

    const inlineAttachments = (parsed.attachments || []).map((file) => ({
      filename: file.filename || 'attachment',
      contentType: file.contentType,
      size: file.size,
      cid: file.cid ? String(file.cid).replace(/^<|>$/g, '') : undefined,
      content: file.content ? file.content.toString('base64') : undefined,
      inline: file.contentDisposition === 'inline' || Boolean(file.cid),
    }));

    const htmlWithEmbeddedImages = embedCidImagesInHtml(parsed.html || '', parsed.attachments || []);

    return {
      ...summary,
      seen: true,
      cc: formatAddressList(parsed.cc?.value || []),
      bcc: formatAddressList(parsed.bcc?.value || []),
      replyTo: formatAddressList(parsed.replyTo?.value || []),
      text: parsed.text || '',
      html: htmlWithEmbeddedImages,
      attachments: inlineAttachments.map(({ filename, contentType, size, cid, inline }) => ({
        filename,
        contentType,
        size,
        cid,
        inline,
      })),
      references: parsed.references || [],
      inReplyTo: parsed.inReplyTo || null,
    };
  });
}

export async function markMessageRead({ folder = 'INBOX', uid, seen = true } = {}) {
  const numericUid = Number(uid);
  if (!numericUid) throw new Error('Valid message uid is required');

  return withImapClient(async (client) => {
    await client.mailboxOpen(folder);
    if (seen) {
      await client.messageFlagsAdd(String(numericUid), ['\\Seen'], { uid: true });
    } else {
      await client.messageFlagsRemove(String(numericUid), ['\\Seen'], { uid: true });
    }
    return { success: true };
  });
}

export async function deleteMessage({ folder = 'INBOX', uid } = {}) {
  const numericUid = Number(uid);
  if (!numericUid) throw new Error('Valid message uid is required');

  return withImapClient(async (client) => {
    await client.mailboxOpen(folder);
    await client.messageDelete(String(numericUid), { uid: true });
    return { success: true };
  });
}

export async function sendMailboxEmail({ to, cc, bcc, subject, text, html, attachments } = {}) {
  if (!to) throw new Error('Recipient (to) is required');
  if (!subject) throw new Error('Subject is required');
  if (!text && !html) throw new Error('Message body is required');

  return deliverOutboundMail({
    from: getMailFromHeader(),
    to,
    cc: cc || undefined,
    bcc: bcc || undefined,
    subject,
    text,
    html,
    attachments,
  });
}

export async function replyToMessage({
  folder = 'INBOX',
  uid,
  text,
  html,
  replyAll = false,
  attachments,
} = {}) {
  const original = await getMessageByUid({ folder, uid });
  const replyToAddress = extractReplyAddress(original.replyTo || original.from);
  if (!replyToAddress) throw new Error('Could not determine reply address');

  let to = replyToAddress;
  let cc;

  if (replyAll) {
    const recipients = new Set();
    [original.to, original.cc]
      .join(',')
      .split(',')
      .map((part) => extractReplyAddress(part.trim()))
      .filter(Boolean)
      .forEach((addr) => {
        if (addr.toLowerCase() !== MAIL_FROM.toLowerCase()) recipients.add(addr);
      });
    recipients.delete(replyToAddress);
    cc = Array.from(recipients).join(', ') || undefined;
  }

  const subject = original.subject?.startsWith('Re:')
    ? original.subject
    : `Re: ${original.subject || ''}`;

  const references = [
    ...(Array.isArray(original.references) ? original.references : []),
    original.messageId,
  ].filter(Boolean);

  const content = buildMailContent({ text, html });
  const normalizedAttachments = normalizeAttachments(attachments);
  const mailOptions = {
    from: getMailFromHeader(),
    to,
    cc,
    subject,
    text: content.text,
    html: content.html,
    attachments: normalizedAttachments,
    inReplyTo: original.messageId || undefined,
    references: references.length ? references.join(' ') : undefined,
  };

  const result = await deliverOutboundMail(mailOptions);

  await withImapClient(async (client) => {
    try {
      await client.mailboxOpen(folder);
      await client.messageFlagsAdd(String(uid), ['\\Answered'], { uid: true });
    } catch {
      // non-fatal
    }
  });

  return result;
}

function extractReplyAddress(value = '') {
  const input = String(value || '').trim();
  if (!input) return '';
  const match = input.match(/<([^>]+)>/);
  if (match) return match[1].trim();
  if (input.includes('@')) return input;
  return '';
}

function embedCidImagesInHtml(html, attachments = []) {
  if (!html || !attachments.length) return html || '';

  const cidMap = new Map();
  for (const file of attachments) {
    if (!file.content || !file.cid) continue;
    const normalized = String(file.cid).replace(/^<|>$/g, '');
    const dataUrl = `data:${file.contentType || 'application/octet-stream'};base64,${file.content.toString('base64')}`;
    cidMap.set(normalized.toLowerCase(), dataUrl);
    cidMap.set(String(file.cid).toLowerCase(), dataUrl);
  }

  if (cidMap.size === 0) return html;

  return String(html).replace(/src=["']cid:([^"']+)["']/gi, (match, cidRef) => {
    const key = String(cidRef).replace(/^<|>$/g, '').toLowerCase();
    const dataUrl = cidMap.get(key);
    return dataUrl ? `src="${dataUrl}"` : match;
  });
}

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function htmlToPlainText(html = '') {
  return String(html)
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/p>/gi, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function normalizeAttachments(attachments = []) {
  if (!Array.isArray(attachments)) return [];
  return attachments
    .filter((item) => item?.filename && item?.content)
    .map((item) => {
      const attachment = {
        filename: String(item.filename),
        content: Buffer.from(String(item.content), 'base64'),
        contentType: item.contentType || undefined,
      };
      if (item.cid) attachment.cid = String(item.cid);
      return attachment;
    });
}

function buildMailContent({ text, html } = {}) {
  const htmlBody = html || (text ? `<div style="font-family:Arial,sans-serif;white-space:pre-wrap;">${escapeHtml(text)}</div>` : '');
  const textBody = text || htmlToPlainText(htmlBody);
  return { html: htmlBody || undefined, text: textBody || undefined };
}

async function buildRawMessage(mailOptions) {
  const composer = new MailComposer(mailOptions);
  const message = composer.compile();
  return new Promise((resolve, reject) => {
    message.build((err, raw) => {
      if (err) reject(err);
      else resolve(raw);
    });
  });
}

async function resolveSentMailboxCandidates(client) {
  const list = await client.list();
  const candidates = [];
  const seen = new Set();

  const push = (path) => {
    const key = String(path || '').trim();
    if (!key) return;
    const normalized = key.toLowerCase();
    if (seen.has(normalized)) return;
    seen.add(normalized);
    candidates.push(key);
  };

  for (const entry of list) {
    if (entry.specialUse === '\\Sent') push(entry.path);
  }

  for (const entry of list) {
    const name = String(entry.name || '');
    const path = String(entry.path || '');
    if (
      /^sent(\s|$|items|mail)?$/i.test(name) ||
      /(^|[./])sent(\s|$|items|mail)?$/i.test(path) ||
      /sent items/i.test(name) ||
      /sent mail/i.test(name)
    ) {
      push(entry.path);
    }
  }

  // Common provider fallbacks (cPanel / Dovecot / Gmail-style)
  const delimiter =
    list.find((entry) => entry.delimiter)?.delimiter ||
    list.find((entry) => entry.path?.includes('.'))?.delimiter ||
    '.';

  push('Sent');
  push('INBOX.Sent');
  push(`INBOX${delimiter}Sent`);
  push('Sent Items');
  push('Sent Messages');
  push('[Gmail]/Sent Mail');

  return { list, candidates, delimiter };
}

async function ensureMailboxExists(client, path) {
  try {
    await client.mailboxCreate(path);
  } catch (error) {
    const message = String(error?.message || error || '').toLowerCase();
    // Already exists is fine
    if (
      message.includes('already') ||
      message.includes('exists') ||
      message.includes('duplicate')
    ) {
      return;
    }
    throw error;
  }
}

async function appendRawToMailbox(client, path, raw) {
  const content = Buffer.isBuffer(raw) ? raw : Buffer.from(raw);
  // Prefer object form supported by modern imapflow, then positional fallback
  try {
    return await client.append(path, content, {
      flags: ['\\Seen'],
      internalDate: new Date(),
    });
  } catch {
    return await client.append(path, content, ['\\Seen'], new Date());
  }
}

async function appendMessageToSent(mailOptions) {
  const raw = await buildRawMessage({
    ...mailOptions,
    date: mailOptions.date || new Date(),
  });

  return withImapClient(async (client) => {
    const { candidates, delimiter } = await resolveSentMailboxCandidates(client);
    const errors = [];

    for (const path of candidates) {
      try {
        const result = await appendRawToMailbox(client, path, raw);
        return {
          savedToSent: true,
          sentFolder: path,
          uid: result?.uid ?? null,
        };
      } catch (error) {
        errors.push(`${path}: ${error.message || error}`);
      }
    }

    // Create a Sent mailbox and retry when none of the known paths worked
    const createPaths = [`INBOX${delimiter}Sent`, 'Sent', 'INBOX.Sent'];
    for (const path of createPaths) {
      try {
        await ensureMailboxExists(client, path);
        const result = await appendRawToMailbox(client, path, raw);
        return {
          savedToSent: true,
          sentFolder: path,
          uid: result?.uid ?? null,
        };
      } catch (error) {
        errors.push(`create/append ${path}: ${error.message || error}`);
      }
    }

    throw new Error(
      `Could not save message to Sent folder. Tried: ${errors.slice(0, 6).join(' | ')}`
    );
  });
}

async function deliverOutboundMail(mailOptions) {
  const content = buildMailContent({ text: mailOptions.text, html: mailOptions.html });
  const normalizedAttachments = normalizeAttachments(mailOptions.attachments);
  const outbound = buildDeliverableMailOptions({
    ...mailOptions,
    text: content.text,
    html: content.html,
    attachments: normalizedAttachments,
  });

  const transporter = getTransporter();
  const info = await transporter.sendMail(outbound);

  let savedToSent = false;
  let sentFolder = null;
  let sentUid = null;
  let saveError = null;
  try {
    const saved = await appendMessageToSent({
      ...outbound,
      messageId: info.messageId,
    });
    savedToSent = Boolean(saved?.savedToSent);
    sentFolder = saved?.sentFolder || null;
    sentUid = saved?.uid ?? null;
  } catch (error) {
    saveError = error.message || 'Failed to save to Sent folder';
    console.warn('Failed to save outbound message to Sent folder:', saveError);
  }

  return {
    success: true,
    messageId: info.messageId,
    savedToSent,
    sentFolder,
    sentUid,
    saveError,
  };
}

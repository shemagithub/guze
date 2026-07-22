import nodemailer from 'nodemailer';
import MailComposer from 'nodemailer/lib/mail-composer/index.js';
import {
  assertMailCredentials,
  getImapConfig,
  getMailFromHeader,
  getSmtpConfig,
  MAIL_FROM,
} from './mailConfig.js';

let smtpTransporter = null;
let imapDepsPromise = null;

async function loadImapDeps() {
  if (!imapDepsPromise) {
    imapDepsPromise = (async () => {
      try {
        const [{ ImapFlow }, { simpleParser }] = await Promise.all([
          import('imapflow'),
          import('mailparser'),
        ]);
        return { ImapFlow, simpleParser };
      } catch (error) {
        imapDepsPromise = null;
        const hint =
          'Run on the server: npm install imapflow mailparser (or npm install in the backend folder)';
        throw new Error(`${hint}. Original error: ${error.message}`);
      }
    })();
  }
  return imapDepsPromise;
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
  const { ImapFlow } = await loadImapDeps();
  const client = new ImapFlow(getImapConfig());
  try {
    await client.connect();
    return await fn(client);
  } finally {
    try {
      await client.logout();
    } catch {
      // ignore logout errors
    }
  }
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
  await transporter.verify();
  return {
    imap: getImapConfig().host,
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

    const { simpleParser } = await loadImapDeps();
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

async function resolveSentMailboxPath(client) {
  const list = await client.list();
  const bySpecial = list.find((entry) => entry.specialUse === '\\Sent');
  if (bySpecial) return bySpecial.path;

  const byName = list.find(
    (entry) =>
      /^sent(\s|$|\/)/i.test(String(entry.name || '')) ||
      /(^|\.|\/)sent$/i.test(String(entry.path || ''))
  );
  if (byName) return byName.path;

  return 'Sent';
}

async function appendMessageToSent(mailOptions) {
  const raw = await buildRawMessage({
    ...mailOptions,
    date: mailOptions.date || new Date(),
  });

  return withImapClient(async (client) => {
    const sentFolder = await resolveSentMailboxPath(client);
    await client.append(sentFolder, raw, ['\\Seen'], new Date());
    return { savedToSent: true, sentFolder };
  });
}

async function deliverOutboundMail(mailOptions) {
  const content = buildMailContent({ text: mailOptions.text, html: mailOptions.html });
  const normalizedAttachments = normalizeAttachments(mailOptions.attachments);
  const outbound = {
    ...mailOptions,
    text: content.text,
    html: content.html,
    attachments: normalizedAttachments,
  };

  const transporter = getTransporter();
  const info = await transporter.sendMail(outbound);

  let savedToSent = false;
  let sentFolder = null;
  try {
    const saved = await appendMessageToSent({
      ...outbound,
      messageId: info.messageId,
    });
    savedToSent = Boolean(saved?.savedToSent);
    sentFolder = saved?.sentFolder || null;
  } catch (error) {
    console.warn('Failed to save outbound message to Sent folder:', error.message);
  }

  return {
    success: true,
    messageId: info.messageId,
    savedToSent,
    sentFolder,
  };
}

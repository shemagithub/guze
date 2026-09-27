import {
  deleteMessage,
  getMessageByUid,
  listMailboxFolders,
  listMessages,
  markMessageRead,
  replyToMessage,
  sendMailboxEmail,
  testMailboxConnection,
} from '../services/mailboxService.js';
import { assertAdminRequest } from '../utils/authUser.js';
import { getSmtpConfig } from '../services/mailConfig.js';

async function requireAdmin(req, res) {
  if (!(await assertAdminRequest(req))) {
    res.status(403).json({ success: false, message: 'Admin access required' });
    return false;
  }
  return true;
}

function softMailboxFailure(error, fallback) {
  const message = error?.message || fallback;
  const lower = String(message).toLowerCase();
  const hint = lower.includes('not a constructor') || lower.includes('mailbox packages')
    ? 'Redeploy backend/services/mailboxService.js and run npm install imapflow mailparser in the app root, then Restart.'
    : lower.includes('not configured')
      ? 'Set EMAIL_USER and EMAIL_PASSWORD in backend .env (or cPanel Environment variables), then Restart.'
      : lower.includes('imap') || lower.includes('connect')
        ? 'Try IMAP_HOST=localhost in backend .env on cPanel, then Restart.'
        : undefined;
  return {
    success: false,
    connected: false,
    message,
    hint,
  };
}

/**
 * Read endpoints return HTTP 200 with success:false on IMAP failures
 * so the admin UI can show a banner instead of flooding the console with 503s.
 */
export async function getMailboxStatus(req, res) {
  if (!(await requireAdmin(req, res))) return;
  try {
    const data = await testMailboxConnection();
    return res.json({ success: true, connected: true, data });
  } catch (error) {
    console.error('Mailbox status error:', error);
    const smtp = getSmtpConfig();
    return res.json({
      ...softMailboxFailure(error, 'Failed to connect to mailbox'),
      data: {
        imap: process.env.IMAP_HOST || smtp.host,
        smtp: smtp.host,
        user: smtp.auth.user,
      },
    });
  }
}

export async function getFolders(req, res) {
  if (!(await requireAdmin(req, res))) return;
  try {
    const folders = await listMailboxFolders();
    return res.json({ success: true, connected: true, data: folders });
  } catch (error) {
    console.error('List folders error:', error);
    return res.json({
      ...softMailboxFailure(error, 'Failed to list folders'),
      data: [{ path: 'INBOX', name: 'INBOX', messages: null, unseen: null }],
    });
  }
}

export async function getMessages(req, res) {
  if (!(await requireAdmin(req, res))) return;
  try {
    const { folder = 'INBOX', page = 1, limit = 25, search = '' } = req.query;
    const data = await listMessages({ folder, page, limit, search });
    return res.json({ success: true, connected: true, data });
  } catch (error) {
    console.error('List messages error:', error);
    const { folder = 'INBOX', page = 1, limit = 25 } = req.query;
    return res.json({
      ...softMailboxFailure(error, 'Failed to fetch messages'),
      data: {
        folder,
        page: Number(page) || 1,
        limit: Number(limit) || 25,
        total: 0,
        messages: [],
      },
    });
  }
}

export async function getMessage(req, res) {
  if (!(await requireAdmin(req, res))) return;
  try {
    const { uid } = req.params;
    const { folder = 'INBOX' } = req.query;
    const data = await getMessageByUid({ folder, uid });
    return res.json({ success: true, data });
  } catch (error) {
    console.error('Get message error:', error);
    const status = error.message === 'Message not found' ? 404 : 400;
    return res.status(status).json(softMailboxFailure(error, 'Failed to fetch message'));
  }
}

export async function sendMessage(req, res) {
  if (!(await requireAdmin(req, res))) return;
  try {
    const { to, cc, bcc, subject, text, html, attachments } = req.body || {};
    const data = await sendMailboxEmail({ to, cc, bcc, subject, text, html, attachments });
    return res.json({ success: true, data, message: 'Email sent successfully' });
  } catch (error) {
    console.error('Send message error:', error);
    return res.status(400).json(softMailboxFailure(error, 'Failed to send email'));
  }
}

export async function replyMessage(req, res) {
  if (!(await requireAdmin(req, res))) return;
  try {
    const { uid } = req.params;
    const { folder = 'INBOX', text, html, replyAll = false, attachments } = req.body || {};
    const data = await replyToMessage({ folder, uid, text, html, replyAll, attachments });
    return res.json({ success: true, data, message: 'Reply sent successfully' });
  } catch (error) {
    console.error('Reply message error:', error);
    return res.status(400).json(softMailboxFailure(error, 'Failed to send reply'));
  }
}

export async function patchMessageRead(req, res) {
  if (!(await requireAdmin(req, res))) return;
  try {
    const { uid } = req.params;
    const { folder = 'INBOX', seen = true } = req.body || {};
    const data = await markMessageRead({ folder, uid, seen });
    return res.json({ success: true, data });
  } catch (error) {
    console.error('Mark read error:', error);
    return res.status(400).json(softMailboxFailure(error, 'Failed to update message'));
  }
}

export async function removeMessage(req, res) {
  if (!(await requireAdmin(req, res))) return;
  try {
    const { uid } = req.params;
    const { folder = 'INBOX' } = req.query;
    const data = await deleteMessage({ folder, uid });
    return res.json({ success: true, data, message: 'Message deleted' });
  } catch (error) {
    console.error('Delete message error:', error);
    return res.status(400).json(softMailboxFailure(error, 'Failed to delete message'));
  }
}

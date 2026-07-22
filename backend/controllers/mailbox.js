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

function isAdminUser(req) {
  const role = String(req.user?.role || req.user?.Role || '').toLowerCase();
  return role === 'admin';
}

function requireAdmin(req, res) {
  if (!isAdminUser(req)) {
    res.status(403).json({ success: false, message: 'Admin access required' });
    return false;
  }
  return true;
}

export async function getMailboxStatus(req, res) {
  if (!requireAdmin(req, res)) return;
  try {
    const data = await testMailboxConnection();
    return res.json({ success: true, data });
  } catch (error) {
    console.error('Mailbox status error:', error);
    return res.status(500).json({
      success: false,
      message: error.message || 'Failed to connect to mailbox',
    });
  }
}

export async function getFolders(req, res) {
  if (!requireAdmin(req, res)) return;
  try {
    const folders = await listMailboxFolders();
    return res.json({ success: true, data: folders });
  } catch (error) {
    console.error('List folders error:', error);
    return res.status(500).json({
      success: false,
      message: error.message || 'Failed to list folders',
    });
  }
}

export async function getMessages(req, res) {
  if (!requireAdmin(req, res)) return;
  try {
    const { folder = 'INBOX', page = 1, limit = 25, search = '' } = req.query;
    const data = await listMessages({ folder, page, limit, search });
    return res.json({ success: true, data });
  } catch (error) {
    console.error('List messages error:', error);
    return res.status(500).json({
      success: false,
      message: error.message || 'Failed to fetch messages',
    });
  }
}

export async function getMessage(req, res) {
  if (!requireAdmin(req, res)) return;
  try {
    const { uid } = req.params;
    const { folder = 'INBOX' } = req.query;
    const data = await getMessageByUid({ folder, uid });
    return res.json({ success: true, data });
  } catch (error) {
    console.error('Get message error:', error);
    const status = error.message === 'Message not found' ? 404 : 500;
    return res.status(status).json({
      success: false,
      message: error.message || 'Failed to fetch message',
    });
  }
}

export async function sendMessage(req, res) {
  if (!requireAdmin(req, res)) return;
  try {
    const { to, cc, bcc, subject, text, html, attachments } = req.body || {};
    const data = await sendMailboxEmail({ to, cc, bcc, subject, text, html, attachments });
    return res.json({ success: true, data, message: 'Email sent successfully' });
  } catch (error) {
    console.error('Send message error:', error);
    return res.status(400).json({
      success: false,
      message: error.message || 'Failed to send email',
    });
  }
}

export async function replyMessage(req, res) {
  if (!requireAdmin(req, res)) return;
  try {
    const { uid } = req.params;
    const { folder = 'INBOX', text, html, replyAll = false, attachments } = req.body || {};
    const data = await replyToMessage({ folder, uid, text, html, replyAll, attachments });
    return res.json({ success: true, data, message: 'Reply sent successfully' });
  } catch (error) {
    console.error('Reply message error:', error);
    return res.status(400).json({
      success: false,
      message: error.message || 'Failed to send reply',
    });
  }
}

export async function patchMessageRead(req, res) {
  if (!requireAdmin(req, res)) return;
  try {
    const { uid } = req.params;
    const { folder = 'INBOX', seen = true } = req.body || {};
    const data = await markMessageRead({ folder, uid, seen });
    return res.json({ success: true, data });
  } catch (error) {
    console.error('Mark read error:', error);
    return res.status(400).json({
      success: false,
      message: error.message || 'Failed to update message',
    });
  }
}

export async function removeMessage(req, res) {
  if (!requireAdmin(req, res)) return;
  try {
    const { uid } = req.params;
    const { folder = 'INBOX' } = req.query;
    const data = await deleteMessage({ folder, uid });
    return res.json({ success: true, data, message: 'Message deleted' });
  } catch (error) {
    console.error('Delete message error:', error);
    return res.status(400).json({
      success: false,
      message: error.message || 'Failed to delete message',
    });
  }
}

import { resolveAuthUserId } from '../utils/authUser.js';
import {
  ensureNotificationTables,
  getUnreadCount,
  listNotifications,
  markAllNotificationsRead,
  markNotificationRead,
  registerPushToken,
  unregisterPushToken,
} from '../services/notificationService.js';

function userIdFromReq(req) {
  return resolveAuthUserId(req.user);
}

export async function registerToken(req, res) {
  try {
    const userId = userIdFromReq(req);
    if (!userId) return res.status(401).json({ success: false, error: 'Unauthorized' });
    const { token, platform, deviceName } = req.body || {};
    if (!token || typeof token !== 'string') {
      return res.status(400).json({ success: false, error: 'token is required' });
    }
    await registerPushToken(userId, { token, platform, deviceName });
    return res.json({ success: true });
  } catch (e) {
    console.error('registerToken:', e);
    return res.status(500).json({ success: false, error: 'Failed to register token' });
  }
}

export async function unregisterToken(req, res) {
  try {
    const userId = userIdFromReq(req);
    if (!userId) return res.status(401).json({ success: false, error: 'Unauthorized' });
    const { token } = req.body || {};
    if (!token) return res.status(400).json({ success: false, error: 'token is required' });
    await unregisterPushToken(userId, token);
    return res.json({ success: true });
  } catch (e) {
    console.error('unregisterToken:', e);
    return res.status(500).json({ success: false, error: 'Failed to unregister token' });
  }
}

export async function getMyNotifications(req, res) {
  try {
    const userId = userIdFromReq(req);
    if (!userId) return res.status(401).json({ success: false, error: 'Unauthorized' });
    await ensureNotificationTables();
    const { limit, offset } = req.query || {};
    const result = await listNotifications(userId, { limit, offset });
    return res.json({ success: true, ...result });
  } catch (e) {
    console.error('getMyNotifications:', e);
    return res.status(500).json({ success: false, error: 'Failed to load notifications' });
  }
}

export async function getUnread(req, res) {
  try {
    const userId = userIdFromReq(req);
    if (!userId) return res.status(401).json({ success: false, error: 'Unauthorized' });
    const unread = await getUnreadCount(userId);
    return res.json({ success: true, unread });
  } catch (e) {
    console.error('getUnread:', e);
    return res.status(500).json({ success: false, error: 'Failed to load unread count' });
  }
}

export async function markRead(req, res) {
  try {
    const userId = userIdFromReq(req);
    if (!userId) return res.status(401).json({ success: false, error: 'Unauthorized' });
    await markNotificationRead(userId, req.params.id);
    return res.json({ success: true });
  } catch (e) {
    console.error('markRead:', e);
    return res.status(500).json({ success: false, error: 'Failed to mark read' });
  }
}

export async function markAllRead(req, res) {
  try {
    const userId = userIdFromReq(req);
    if (!userId) return res.status(401).json({ success: false, error: 'Unauthorized' });
    await markAllNotificationsRead(userId);
    return res.json({ success: true });
  } catch (e) {
    console.error('markAllRead:', e);
    return res.status(500).json({ success: false, error: 'Failed to mark all read' });
  }
}

import express from 'express';
import { authenticateToken } from '../controllers/users.js';
import {
  getMyNotifications,
  getUnread,
  markAllRead,
  markRead,
  registerToken,
  unregisterToken,
} from '../controllers/notifications.js';

const router = express.Router();

router.use(authenticateToken);

router.post('/register-token', registerToken);
router.post('/unregister-token', unregisterToken);
router.get('/', getMyNotifications);
router.get('/unread-count', getUnread);
router.patch('/:id/read', markRead);
router.post('/read-all', markAllRead);

export default router;

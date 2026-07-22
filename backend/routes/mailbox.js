import express from 'express';
import { authenticateToken } from '../controllers/users.js';
import {
  removeMessage as removeMessageHandler,
  getFolders,
  getMailboxStatus,
  getMessage,
  getMessages,
  patchMessageRead,
  replyMessage,
  sendMessage,
} from '../controllers/mailbox.js';

const router = express.Router();

router.use(authenticateToken);

router.get('/status', getMailboxStatus);
router.get('/folders', getFolders);
router.get('/messages', getMessages);
router.get('/messages/:uid', getMessage);
router.post('/send', sendMessage);
router.post('/messages/:uid/reply', replyMessage);
router.patch('/messages/:uid/read', patchMessageRead);
router.delete('/messages/:uid', removeMessageHandler);

export default router;

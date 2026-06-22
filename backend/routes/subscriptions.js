import express from 'express';
import {
  subscribeToNewsletter,
  unsubscribeFromNewsletter,
  getAllSubscriptions,
  getSubscriptionStats,
  deleteSubscription,
  updateSubscriptionStatus
} from '../controllers/subscriptions.js';
import { authenticateToken } from '../controllers/users.js';

const router = express.Router();

// Public routes
router.post('/subscribe', subscribeToNewsletter);
router.post('/unsubscribe', unsubscribeFromNewsletter);

// Admin routes (require authentication)
router.get('/admin/all', authenticateToken, getAllSubscriptions);
router.get('/admin/stats', authenticateToken, getSubscriptionStats);
router.delete('/admin/:id', authenticateToken, deleteSubscription);
router.put('/admin/:id/status', authenticateToken, updateSubscriptionStatus);

export default router;

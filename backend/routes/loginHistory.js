import express from 'express';
import { getLoginHistory, getLoginStats } from '../controllers/loginHistory.js';
import { authenticateToken } from '../controllers/users.js';

const router = express.Router();

// Get user login history
router.get('/history', authenticateToken, getLoginHistory);

// Get login statistics
router.get('/stats', authenticateToken, getLoginStats);

export default router;

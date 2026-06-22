import express from 'express';
import { authenticateToken } from '../controllers/users.js';
import { createReturnRequest, listMyReturns, listAllReturns, updateReturnStatus, getReturnById } from '../controllers/returns.js';

const router = express.Router();

router.use(authenticateToken);
// User routes
router.get('/me', listMyReturns);
router.post('/', createReturnRequest);

// Admin routes
router.get('/', listAllReturns);
router.get('/:id', getReturnById);
router.put('/:id/status', updateReturnStatus);

export default router;



import express from 'express';
import { authenticateToken } from '../controllers/users.js';
import { listTransactions } from '../controllers/transactions.js';

const router = express.Router();

router.use(authenticateToken);
router.get('/', listTransactions);

export default router;



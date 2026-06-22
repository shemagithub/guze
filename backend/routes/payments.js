import express from 'express';
import { authenticateToken } from '../controllers/users.js';
import {
  getWebConfig,
  payIn,
  paymentCallback,
  getPaymentStatus,
} from '../controllers/touchPay.js';

const router = express.Router();

router.post('/touchpay/callback', paymentCallback);
router.get('/touchpay/status', authenticateToken, getPaymentStatus);
router.get('/touchpay/web-config/:orderId', authenticateToken, getWebConfig);
router.post('/touchpay/payin', authenticateToken, payIn);

export default router;

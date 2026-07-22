import express from 'express';
import { authenticateToken } from '../controllers/users.js';
import {
  getUnifiedPaymentStatus,
  getXentriPayStatus,
  collectPayment,
  pollCollectionStatus,
  adminGetWallet,
  adminListTransactions,
  adminSyncPendingTransactions,
  adminRefreshCollectionStatus,
  adminCreatePayout,
  adminCheckPayoutStatus,
  adminValidateAccount,
  xentriPayCallback,
  collectCustomOrderPayment,
  pollCustomOrderCollectionStatus,
  syncCustomOrderPayment,
  syncOrderPayment,
} from '../controllers/xentriPay.js';

const router = express.Router();

router.get('/status', authenticateToken, getUnifiedPaymentStatus);

router.get('/xentripay/status', authenticateToken, getXentriPayStatus);
router.post('/xentripay/collect', authenticateToken, collectPayment);
router.post('/xentripay/custom-order/collect', authenticateToken, collectCustomOrderPayment);
router.post('/xentripay/callback', xentriPayCallback);
router.get('/xentripay/callback', xentriPayCallback);
router.get('/xentripay/collection-status/:orderId', authenticateToken, pollCollectionStatus);
router.post('/xentripay/order/:orderId/sync', authenticateToken, syncOrderPayment);
router.get('/xentripay/custom-order/collection-status/:customOrderId', authenticateToken, pollCustomOrderCollectionStatus);
router.post('/xentripay/custom-order/:customOrderId/sync', authenticateToken, syncCustomOrderPayment);
router.get('/xentripay/wallet', authenticateToken, adminGetWallet);
router.get('/xentripay/transactions', authenticateToken, adminListTransactions);
router.post('/xentripay/transactions/sync-pending', authenticateToken, adminSyncPendingTransactions);
router.post('/xentripay/collections/:refid/refresh', authenticateToken, adminRefreshCollectionStatus);
router.post('/xentripay/payouts', authenticateToken, adminCreatePayout);
router.get('/xentripay/payouts/check-status', authenticateToken, adminCheckPayoutStatus);
router.post('/xentripay/validate-account', authenticateToken, adminValidateAccount);

export default router;

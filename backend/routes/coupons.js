import express from 'express';
import {
  getAllCoupons,
  getCouponById,
  createCoupon,
  updateCoupon,
  deleteCoupon,
  toggleCouponStatus,
  getCouponStats,
  validateCoupon,
  redeemCoupon
} from '../controllers/coupons.js';

const router = express.Router();

// Public routes
router.post('/validate', validateCoupon);
router.post('/redeem', redeemCoupon);

// Admin routes
router.get('/', getAllCoupons);
router.get('/stats', getCouponStats);
router.get('/:id', getCouponById);
router.post('/', createCoupon);
router.put('/:id', updateCoupon);
router.delete('/:id', deleteCoupon);
router.patch('/:id/toggle-status', toggleCouponStatus);

export default router;

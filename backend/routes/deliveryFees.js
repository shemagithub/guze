import express from 'express';
import {
  getDeliveryFeeQuote,
  getActiveDeliveryFees,
  getAllDeliveryFees,
  createDeliveryFee,
  updateDeliveryFee,
  deleteDeliveryFee,
} from '../controllers/deliveryFees.js';

const router = express.Router();

router.get('/quote', getDeliveryFeeQuote);
router.get('/active', getActiveDeliveryFees);
router.get('/', getAllDeliveryFees);
router.post('/', createDeliveryFee);
router.put('/:id', updateDeliveryFee);
router.delete('/:id', deleteDeliveryFee);

export default router;

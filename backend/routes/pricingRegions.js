import express from 'express';
import {
  getPricingGeo,
  getPricingQuote,
  getActivePricingRegions,
  getCurrencyPricingMap,
  getAllPricingRegions,
  createPricingRegion,
  updatePricingRegion,
  deletePricingRegion,
} from '../controllers/pricingRegions.js';

const router = express.Router();

router.get('/geo', getPricingGeo);
router.get('/quote', getPricingQuote);
router.get('/active', getActivePricingRegions);
router.get('/currency-map', getCurrencyPricingMap);
router.get('/', getAllPricingRegions);
router.post('/', createPricingRegion);
router.put('/:id', updatePricingRegion);
router.delete('/:id', deletePricingRegion);

export default router;

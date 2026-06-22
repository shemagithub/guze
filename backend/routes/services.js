import express from 'express';
import {
  createService,
  getServices,
  getServiceById,
  updateService,
  deleteService,
  searchServices,
  getServiceStats,
  getServiceCategories
} from '../controllers/services.js';

const router = express.Router();

// Create new service
router.post('/', createService);

// Get all services
router.get('/', getServices);

// Get service statistics
router.get('/stats', getServiceStats);

// Get service categories
router.get('/categories', getServiceCategories);

// Search services
router.get('/search', searchServices);

// Get service by ID
router.get('/:id', getServiceById);

// Update service
router.put('/:id', updateService);

// Delete service
router.delete('/:id', deleteService);

export default router;

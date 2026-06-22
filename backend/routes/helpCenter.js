import express from 'express';
import { authenticateToken } from '../controllers/users.js';
import {
  getAllContent,
  getPublicContent,
  getItem,
  createItem,
  updateItem,
  deleteItem,
  updateMultipleItems,
  reorderItems
} from '../controllers/helpCenter.js';

const router = express.Router();

// Public routes (no auth required)
router.get('/public', getPublicContent);

// Protected routes (require authentication)
router.use(authenticateToken);

// Get all help center content
router.get('/', getAllContent);

// Get single help center item
router.get('/:id', getItem);

// Create new help center item
router.post('/', createItem);

// Update help center item
router.put('/:id', updateItem);

// Delete help center item
router.delete('/:id', deleteItem);

// Update multiple items
router.put('/multiple/update', updateMultipleItems);

// Reorder items
router.put('/reorder', reorderItems);

export default router;

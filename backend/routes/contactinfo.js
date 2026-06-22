import express from 'express';
import {
  getAllContactInfo,
  getPublicContactInfo,
  getContactInfoById,
  createContactInfo,
  updateContactInfo,
  deleteContactInfo,
  bulkUpdateContactInfo,
  getContactInfoByType,
  getPublicSocialLinks,
  bulkUpdateSocialLinks
} from '../controllers/contactinfo.js';

const router = express.Router();

// Get all contact information
router.get('/', getAllContactInfo);

// Get public contact information (for frontend display)
router.get('/public', getPublicContactInfo);

// Get public social media links
router.get('/public/social', getPublicSocialLinks);

// Get contact info by ID
router.get('/:id', getContactInfoById);

// Get contact info by type
router.get('/type/:type', getContactInfoByType);

// Create new contact information
router.post('/', createContactInfo);

// Update contact information
router.put('/:id', updateContactInfo);

// Bulk update contact information
router.put('/bulk/update', bulkUpdateContactInfo);

// Bulk update only social media links
router.put('/bulk/social', bulkUpdateSocialLinks);

// Delete contact information
router.delete('/:id', deleteContactInfo);

export default router;

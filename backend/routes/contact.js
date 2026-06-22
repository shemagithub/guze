import express from 'express';
import {
  createContact,
  getContacts,
  getContactById,
  updateContact,
  deleteContact,
  searchContacts,
  getContactsByEmailDomain,
  getContactStats
} from '../controllers/contact.js';

const router = express.Router();

// Create new contact
router.post('/', createContact);

// Get all contacts
router.get('/', getContacts);

// Get contact statistics
router.get('/stats', getContactStats);

// Search contacts
router.get('/search', searchContacts);

// Get contacts by email domain
router.get('/domain/:domain', getContactsByEmailDomain);

// Get contact by ID
router.get('/:id', getContactById);

// Update contact
router.put('/:id', updateContact);

// Delete contact
router.delete('/:id', deleteContact);

export default router; 
import express from 'express';
import { authenticateToken } from '../controllers/users.js';
import { listAddresses, getAddressById, createAddress, updateAddress, deleteAddress, listAddressesByUserId } from '../controllers/addresses.js';

const router = express.Router();

router.use(authenticateToken);

// Admin: list addresses for specified user id
router.get('/user/:id', listAddressesByUserId);

router.get('/', listAddresses);
router.get('/:id', getAddressById);
router.post('/', createAddress);
router.put('/:id', updateAddress);
router.delete('/:id', deleteAddress);

export default router;

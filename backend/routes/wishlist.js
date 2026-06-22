import express from 'express';
import { authenticateToken } from '../controllers/users.js';
import { listWishlist, addToWishlist, removeFromWishlist } from '../controllers/wishlist.js';

const router = express.Router();

router.use(authenticateToken);

router.get('/', listWishlist);
router.post('/', addToWishlist);
router.delete('/:productId', removeFromWishlist);

export default router;



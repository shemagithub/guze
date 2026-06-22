import express from 'express';
import { authenticateToken } from '../controllers/users.js';
import { listCart, addToCart, updateCartItem, removeFromCart, clearCart } from '../controllers/cart.js';

const router = express.Router();

router.use(authenticateToken);

router.get('/', listCart);
router.post('/', addToCart);
router.put('/:productId', updateCartItem);
router.delete('/:productId', removeFromCart);
router.delete('/', clearCart); // Clear entire cart

export default router;



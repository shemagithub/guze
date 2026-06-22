import express from 'express';
import {
  createOrder,
  getOrderById,
  getOrderByIdAdmin,
  getOrdersByUserId,
  getUserOrders,
  getAllOrders,
  updateOrderStatus,
  sendInvoice,
  updatePaymentStatus,
  deleteOrder
} from '../controllers/orders.js';
import { authenticateToken } from '../controllers/users.js';

const router = express.Router();

// Create new order (requires authentication)
router.post('/', authenticateToken, createOrder);

// Get user's orders (requires authentication) - Must come before /:id to avoid route conflicts
router.get('/user/orders', authenticateToken, getOrdersByUserId);

// Get all orders (admin only - requires authentication) - Must come before /:id
router.get('/admin/all', authenticateToken, getAllOrders);

// Get order by ID for admin (requires authentication) - Must come before /:id
router.get('/admin/:id', authenticateToken, getOrderByIdAdmin);

// Update order status (requires authentication - admin only)
router.patch('/:id/status', authenticateToken, updateOrderStatus);

// Send invoice email (requires authentication)
router.post('/:orderId/send-invoice', authenticateToken, sendInvoice);

// Update payment status (requires authentication - admin only)
router.patch('/:orderId/payment-status', authenticateToken, updatePaymentStatus);

// Delete order (requires authentication - admin only) - Must come before GET /:id to avoid conflicts
router.delete('/:id', authenticateToken, deleteOrder);

// Get order by ID (requires authentication) - Must come last to avoid conflicts with other routes
router.get('/:id', authenticateToken, getOrderById);

export default router;

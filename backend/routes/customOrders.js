import { compressUploadedImages } from '../middleware/compressUploadedImages.js';
import express from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import {
  createCustomOrder,
  getCustomOrders,
  getCustomOrderById,
  updateCustomOrderStatus,
  deleteCustomOrder,
  quoteCustomOrder,
  markCustomOrderPaidAdmin,
  getCustomOrderReceipt,
} from '../controllers/customOrders.js';

const router = express.Router();

const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    const customOrderImageDir = path.join(process.cwd(), 'customOrderImage');
    // Ensure directory exists
    if (!fs.existsSync(customOrderImageDir)) {
      fs.mkdirSync(customOrderImageDir, { recursive: true });
    }
    cb(null, customOrderImageDir);
  },
  filename: function (req, file, cb) {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, uniqueSuffix + '-' + file.originalname);
  }
});

const upload = multer({ 
  storage,
  fileFilter: function (req, file, cb) {
    if (file.mimetype.startsWith('image/')) {
      cb(null, true);
    } else {
      req.fileValidationError = 'Only image files are allowed!';
      cb(new Error('Only image files are allowed!'), false);
    }
  },
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB limit per file
    files: 11 // Up to 10 reference images + 1 shoe photo
  }
});

// Error handling middleware for multer
const handleMulterError = (err, req, res, next) => {
  if (err instanceof multer.MulterError) {
    if (err.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({ error: 'File too large. Maximum file size is 10MB per image.' });
    }
    if (err.code === 'LIMIT_FILE_COUNT') {
      return res.status(400).json({ error: 'Too many files. Maximum 10 images per order.' });
    }
    return res.status(400).json({ error: err.message });
  }
  if (err) {
    return res.status(400).json({ error: err.message });
  }
  next();
};

// Create new custom order (reference images + optional customer shoe photo)
router.post(
  '/',
  upload.fields([
    { name: 'images', maxCount: 10 },
    { name: 'shoe_image', maxCount: 1 },
  ]),
  handleMulterError,
  compressUploadedImages,
  createCustomOrder
);

// Get all custom orders
router.get('/', getCustomOrders);

// Get custom order by ID
router.get('/:id/receipt', getCustomOrderReceipt);
router.get('/:id', getCustomOrderById);

// Update custom order status (admin only)
router.put('/:id/status', updateCustomOrderStatus);

// Admin: set quote / price for customer payment
router.put('/:id/quote', quoteCustomOrder);

// Admin: mark as paid manually
router.put('/:id/mark-paid', markCustomOrderPaidAdmin);

// Delete custom order
router.delete('/:id', deleteCustomOrder);

export default router;


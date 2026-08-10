import express from 'express';
import multer from 'multer';
import path from 'path';
import {
  createProduct,
  getProducts,
  getProductById,
  updateProduct,
  deleteProduct,
  searchProducts,
  getProductsByPriceRange,
  addProductRating,
  getProductAverageRating,
  listUserRatings,
  getAllProductRatings,
  getPublicProductReviews,
  deleteProductRating
} from '../controllers/products.js';
import { authenticateToken } from '../controllers/users.js';

const router = express.Router();

// Multer setup for product image uploads
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, path.join('productImage'));
  },
  filename: function (req, file, cb) {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, uniqueSuffix + '-' + file.originalname);
  }
});

const upload = multer({ 
  storage,
  fileFilter: function (req, file, cb) {
    // Accept only image files
    if (file.mimetype.startsWith('image/')) {
      cb(null, true);
    } else {
      cb(new Error('Only image files are allowed!'), false);
    }
  },
  limits: {
    fileSize: 5 * 1024 * 1024, // 5MB limit
    files: 5 // Maximum 5 files
  }
}).fields([
  { name: 'frontimage', maxCount: 1 },
  { name: 'image1', maxCount: 1 },
  { name: 'image2', maxCount: 1 },
  { name: 'image3', maxCount: 1 },
  { name: 'image4', maxCount: 1 }
]);

// Error handling for multer
const uploadFields = (req, res, next) => {
  upload(req, res, (err) => {
    if (err instanceof multer.MulterError) {
      if (err.code === 'LIMIT_FILE_SIZE') {
        return res.status(413).json({ 
          error: 'File too large. Maximum file size is 5MB per image.' 
        });
      }
      if (err.code === 'LIMIT_FILE_COUNT') {
        return res.status(413).json({ 
          error: 'Too many files. Maximum 5 images per request.' 
        });
      }
      if (err.code === 'LIMIT_UNEXPECTED_FILE') {
        return res.status(400).json({ 
          error: 'Unexpected file field. Please check your form field names.' 
        });
      }
    } else if (err) {
      if (err.message === 'Only image files are allowed!') {
        return res.status(400).json({ error: err.message });
      }
      return res.status(400).json({ error: 'File upload error' });
    }
    next();
  });
};

// Add error handling middleware for this router
router.use((err, req, res, next) => {
  console.error('Products route error:', err);
  if (err instanceof multer.MulterError) {
    return res.status(413).json({ error: 'File upload error' });
  }
  next(err);
});

// Create product (with multiple image uploads)
router.post('/', uploadFields, createProduct);

// Get all products
router.get('/', getProducts);

// Search products
router.get('/search', searchProducts);

// Get products by price range
router.get('/price-range', getProductsByPriceRange);

// Admin rating management (must come before /:id routes)
router.get('/ratings/public', getPublicProductReviews);
router.get('/ratings', getAllProductRatings);
router.delete('/ratings/:id', deleteProductRating);

// Get product by ID
router.get('/:id', getProductById);

// Update product (with multiple image uploads)
router.put('/:id', uploadFields, updateProduct);

// Delete product
router.delete('/:id', deleteProduct);

// Ratings
router.post('/:id/ratings', authenticateToken, addProductRating);
router.get('/:id/ratings', getProductAverageRating);
router.get('/me/ratings', authenticateToken, listUserRatings);



export default router; 
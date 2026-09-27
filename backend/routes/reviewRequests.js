import express from 'express';
import multer from 'multer';
import path from 'path';
import { compressUploadedImages } from '../middleware/compressUploadedImages.js';
import { authenticateToken } from '../controllers/users.js';
import {
  createReviewRequest,
  listReviewRequests,
  revokeReviewRequest,
  resendReviewRequestEmail,
  getPublicReviewInvite,
  submitPublicReviewInvite,
} from '../controllers/reviewRequests.js';

const router = express.Router();

const reviewImageUpload = multer({
  storage: multer.diskStorage({
    destination(_req, _file, cb) {
      cb(null, path.join('reviewImage'));
    },
    filename(_req, file, cb) {
      const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
      const safe = String(file.originalname || 'photo.jpg').replace(/[^\w.\-]+/g, '_');
      cb(null, `${uniqueSuffix}-${safe}`);
    },
  }),
  fileFilter(_req, file, cb) {
    if (file.mimetype.startsWith('image/')) cb(null, true);
    else cb(new Error('Only image files are allowed.'), false);
  },
  limits: { fileSize: 5 * 1024 * 1024 },
}).single('reviewImage');

const uploadReviewImage = (req, res, next) => {
  reviewImageUpload(req, res, (err) => {
    if (err instanceof multer.MulterError) {
      if (err.code === 'LIMIT_FILE_SIZE') {
        return res.status(413).json({ success: false, message: 'Image must be smaller than 5MB.' });
      }
      return res.status(400).json({ success: false, message: 'Image upload failed.' });
    }
    if (err) {
      return res.status(400).json({ success: false, message: err.message || 'Image upload failed.' });
    }
    compressUploadedImages(req, res, () => next());
  });
};

// Public (no auth) — guest review form
router.get('/invite/:token', getPublicReviewInvite);
router.post('/invite/:token', uploadReviewImage, submitPublicReviewInvite);

// Admin
router.get('/', authenticateToken, listReviewRequests);
router.post('/', authenticateToken, createReviewRequest);
router.post('/:id/resend', authenticateToken, resendReviewRequestEmail);
router.post('/:id/revoke', authenticateToken, revokeReviewRequest);

export default router;

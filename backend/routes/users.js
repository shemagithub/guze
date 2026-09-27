import { compressUploadedImages } from '../middleware/compressUploadedImages.js';
import express from 'express';
import multer from 'multer';
import path from 'path';
import { 
  createUser, 
  getUsers, 
  getUsersLastLogin,
  getUserById, 
  updateUser, 
  deleteUser, 
  searchUsers, 
  getUsersByRole, 
  getUserStats,
  verifyEmail,
  resendVerificationCode,
  changePassword,
  deleteAccount,
  authenticateToken
} from '../controllers/users.js';

const router = express.Router();

// Multer setup for profile image upload
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, path.join(process.cwd(), 'profileImage'));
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
      cb(new Error('Only image files are allowed!'), false);
    }
  },
  limits: {
    fileSize: 5 * 1024 * 1024 // 5MB limit
  }
});

// Create user (with image upload)
router.post('/', upload.single('profileImage'), compressUploadedImages, createUser);

// Email verification routes
router.post('/verify-email', verifyEmail);
router.post('/resend-verification', resendVerificationCode);

// Get all users
router.get('/', getUsers);

// Get users with last login data
router.get('/last-login', getUsersLastLogin);

// Get user statistics
router.get('/stats', getUserStats);

// Search users
router.get('/search', searchUsers);

// Get users by role
router.get('/role/:role', getUsersByRole);

// Change password (requires authentication)
router.post('/change-password', authenticateToken, changePassword);

// Delete account (requires authentication)
router.delete('/account', authenticateToken, deleteAccount);

// Get user by ID
router.get('/:id', getUserById);

// Update user
router.put('/:id', upload.single('profileImage'), compressUploadedImages, updateUser);

// Delete user
router.delete('/:id', deleteUser);

// Error handling for multer
router.use((err, req, res, next) => {
  if (err instanceof multer.MulterError) {
    if (err.code === 'LIMIT_FILE_SIZE') {
      return res.status(413).json({
        error: 'File too large. Maximum file size is 5MB.'
      });
    }
    return res.status(400).json({ error: 'File upload error' });
  } else if (err) {
    if (err.message === 'Only image files are allowed!') {
      return res.status(400).json({ error: err.message });
    }
    return res.status(400).json({ error: 'File upload error' });
  }
  next(err);
});

export default router; 
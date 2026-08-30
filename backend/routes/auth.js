import express from 'express';
import {
  login,
  register,
  verifyToken,
  verifyEmail,
  resendVerificationCode,
  requestPasswordReset,
  verifyPasswordResetToken,
  resetPassword,
  verifyAdminLogin,
  resendAdminLoginCode,
} from '../controllers/auth.js';

const router = express.Router();

router.post('/login', login);
router.post('/register', register);
router.get('/verify', verifyToken);
router.post('/admin/verify-login', verifyAdminLogin);
router.post('/admin/resend-login-code', resendAdminLoginCode);

// Email verification routes
router.post('/verify-email', verifyEmail);
router.post('/resend-verification', resendVerificationCode);

// Password reset routes
router.post('/forgot-password', requestPasswordReset);
router.post('/verify-reset-token', verifyPasswordResetToken);
router.post('/reset-password', resetPassword);

export default router; 
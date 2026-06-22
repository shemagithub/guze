import express from 'express';
import { login, register, verifyToken, verifyEmail, resendVerificationCode, requestPasswordReset, verifyPasswordResetToken, resetPassword } from '../controllers/auth.js';

const router = express.Router();

router.post('/login', login);
router.post('/register', register);
router.get('/verify', verifyToken);

// Email verification routes
router.post('/verify-email', verifyEmail);
router.post('/resend-verification', resendVerificationCode);

// Password reset routes
router.post('/forgot-password', requestPasswordReset);
router.post('/verify-reset-token', verifyPasswordResetToken);
router.post('/reset-password', resetPassword);

export default router; 
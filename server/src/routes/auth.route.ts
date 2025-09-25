import { Router } from 'express';
import { AuthController } from '../controllers/auth.controller';
import { validateRequest } from '../middlewares/validation';
import { authSchemas } from '../validators/schemas';
import { authenticateToken } from '../middlewares/auth';
import { asyncWrapper } from '../middlewares/errorHandler';

const router = Router();

// Routes publiques (pas d'auth requise)
router.post(
  '/register',
  validateRequest(authSchemas.register),
  asyncWrapper(AuthController.register)
);
router.post('/login', validateRequest(authSchemas.login), asyncWrapper(AuthController.login));
router.post('/verify', asyncWrapper(AuthController.verifyToken));

// Password reset routes (public)
router.post(
  '/forgot-password',
  validateRequest(authSchemas.forgotPassword),
  asyncWrapper(AuthController.requestPasswordReset)
);
router.post(
  '/reset-password',
  validateRequest(authSchemas.resetPassword),
  asyncWrapper(AuthController.resetPassword)
);
router.get('/verify-reset-token/:token', asyncWrapper(AuthController.verifyResetToken));

// Routes protégées (auth requise)
router.get('/profile', authenticateToken, asyncWrapper(AuthController.getProfile));
router.put('/profile', authenticateToken, asyncWrapper(AuthController.updateProfile));
router.post('/change-password', authenticateToken, asyncWrapper(AuthController.changePassword));
router.post('/logout', authenticateToken, asyncWrapper(AuthController.logout));
router.post('/refresh', authenticateToken, asyncWrapper(AuthController.refreshToken));

export default router;

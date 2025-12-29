import { Router } from 'express';
import * as authController from '../../controllers/auth/authController';
import { authMiddleware } from '../../middlewares/authMiddleware';

const router = Router();

router.post('/register', authController.registerController);
router.post('/login', authController.loginController);
router.post('/logout', authMiddleware, authController.logoutController);
router.post('/refresh', authController.refreshTokenController);
router.post('/forgot-password', authController.forgotPasswordController);
router.get('/reset-password-page/:token', authController.renderResetPasswordPageController);
router.post('/reset-password', authController.resetPasswordController);
router.post('/login-temp', authController.loginWithTempPasswordController);

export default router;
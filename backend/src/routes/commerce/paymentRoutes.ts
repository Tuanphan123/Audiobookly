import express from 'express';
import { authMiddleware } from '../../middlewares/authMiddleware';
import PaymentController from '../../controllers/commerce/paymentController';

const router = express.Router();

// VNPay routes
router.post('/vnpay/create', authMiddleware, PaymentController.createVNPayPayment);
router.get('/vnpay/return', PaymentController.vnpayReturn);
router.get('/vnpay/ipn', PaymentController.vnpayIPN);

// Vietcombank QR routes
router.post('/vietcombank/qr', authMiddleware, PaymentController.createVietcombankQR);

// Alias for backward compatibility
router.post('/vnpay/qr', authMiddleware, PaymentController.createVietcombankQR);

// Check order status (for polling)
router.get('/order/:orderId/status', authMiddleware, PaymentController.checkOrderStatus);

// Test complete payment (for development/testing)
router.post('/test/complete', authMiddleware, PaymentController.testCompletePayment);

export default router;
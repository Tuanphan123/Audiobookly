import express from 'express';
import OrderController from '../../controllers/commerce/orderController';
import { authMiddleware } from '../../middlewares/authMiddleware';

const router = express.Router();

// ✅ Route mới - Thêm audiobook miễn phí
router.post('/free', authMiddleware, OrderController.addFreeAudiobook);

// Routes gốc
router.post('/', authMiddleware, OrderController.createOrder);
router.get('/', authMiddleware, OrderController.getUserOrders);
router.get('/:id', authMiddleware, OrderController.getOrderById);
router.put('/:id/cancel', authMiddleware, OrderController.cancelOrder);

export default router;
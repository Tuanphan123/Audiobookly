import { Router } from 'express';
import * as notificationController from '../../controllers/management/notificationsController';
import { authMiddleware } from '../../middlewares/authMiddleware';

const router = Router();

// Áp dụng authMiddleware cho tất cả routes (KHÔNG cần isManager)
router.use(authMiddleware);

// ==================== CUSTOMER NOTIFICATION ROUTES ====================

// GET /api/notifications - Lấy notifications của user hiện tại
router.get('/', notificationController.getNotificationsController);

// PUT /api/notifications/:id/read - Đánh dấu 1 notification đã đọc
router.patch('/:id/read', notificationController.markAsReadController);

// PUT /api/notifications/read-all - Đánh dấu tất cả đã đọc
router.patch('/read-all', notificationController.markAllAsReadController);

// DELETE /api/notifications/:id - Xóa notification
router.delete('/:id', notificationController.deleteNotificationController);

export default router;
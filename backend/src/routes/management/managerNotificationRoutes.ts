import { Router } from 'express';
import * as notificationController from '../../controllers/management/notificationsController';
import { authMiddleware } from '../../middlewares/authMiddleware';
import { isManager } from '../../middlewares/roleMiddleware';

const router = Router();

// Apply middlewares to all routes
router.use(authMiddleware);
router.use(isManager);

// Routes
router.get('/', notificationController.getNotificationsController);
router.put('/:id/read', notificationController.markAsReadController);
router.put('/read-all', notificationController.markAllAsReadController);
router.delete('/:id', notificationController.deleteNotificationController);

export default router;
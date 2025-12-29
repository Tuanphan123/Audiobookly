import { Router } from 'express';
import * as managerOrderController from '../../controllers/management/managerOrderController';
import { authMiddleware } from '../../middlewares/authMiddleware';
import { isManager } from '../../middlewares/roleMiddleware';

const router = Router();

router.use(authMiddleware, isManager);

router.get('/orders/export', managerOrderController.exportOrdersController);
router.get('/orders/stats', managerOrderController.getOrderStatsController);
router.get('/orders', managerOrderController.getAllOrdersController);
router.get('/orders/:id', managerOrderController.getOrderDetailController);
router.put('/orders/:id/status', managerOrderController.updateOrderStatusController);

export default router;
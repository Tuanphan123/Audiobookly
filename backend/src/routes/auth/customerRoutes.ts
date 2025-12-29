import { Router } from 'express';
import * as customerController from '../../controllers/auth/customerController';
import { authMiddleware } from '../../middlewares/authMiddleware';
import { isManager } from '../../middlewares/roleMiddleware';

const router = Router();

router.use(authMiddleware, isManager);

router.get('/', customerController.getAllCustomersController);
router.get('/stats', customerController.getCustomerStatsController);
router.get('/export', customerController.exportCustomersController);
router.get('/:id', customerController.getCustomerDetailController);
router.get('/:id/orders', customerController.getCustomerOrdersController);
router.put('/:id/status', customerController.updateCustomerStatusController);
router.post('/:id/send-email', customerController.sendCustomerEmailController);

export default router;
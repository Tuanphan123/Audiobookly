import { Router } from 'express';
import * as managerCouponController from '../../controllers/management/managerCouponController';
import { authMiddleware } from '../../middlewares/authMiddleware';
import { isManager } from '../../middlewares/roleMiddleware';

const router = Router();

router.post('/coupons', authMiddleware, isManager, managerCouponController.createCouponController);
router.get('/coupons', authMiddleware, isManager, managerCouponController.getAllCouponsController);
router.get('/coupons/:id', authMiddleware, isManager, managerCouponController.getCouponByIdController);
router.put('/coupons/:id', authMiddleware, isManager, managerCouponController.updateCouponController);
router.delete('/coupons/:id', authMiddleware, isManager, managerCouponController.deleteCouponController);
router.put('/coupons/:id/toggle', authMiddleware, isManager, managerCouponController.toggleCouponStatusController);
router.get('/coupons/:id/stats', authMiddleware, isManager, managerCouponController.getCouponStatsController);
router.get('/coupons-stats', authMiddleware, isManager, managerCouponController.getAllCouponsStatsController);

export default router;
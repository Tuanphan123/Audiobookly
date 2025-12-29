import { Router } from 'express';
import * as couponController from '../../controllers/commerce/couponController';
import { authMiddleware } from '../../middlewares/authMiddleware';

const router = Router();

router.use(authMiddleware);

router.post('/apply', couponController.applyCouponController);
router.post('/validate', couponController.validateCouponController);
router.get('/available', couponController.getUserCouponsController);
export default router;
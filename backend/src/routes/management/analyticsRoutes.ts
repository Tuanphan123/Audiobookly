import { Router } from 'express';
import * as analyticsController from '../../controllers/management/managerAnalyticsController';
import { authMiddleware } from '../../middlewares/authMiddleware';

const router = Router();

router.use(authMiddleware);

router.post('/track/pageview', analyticsController.trackPageViewController);
router.post('/track/conversion', analyticsController.trackConversionController);

export default router;
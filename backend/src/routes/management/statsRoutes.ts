import { Router } from 'express';
import * as statsController from '../../controllers/management/managerStatsController';
import { authMiddleware } from '../../middlewares/authMiddleware';
import { isManager } from '../../middlewares/roleMiddleware';

const router = Router();

router.use(authMiddleware, isManager);

router.get('/audiobooks', statsController.getAudiobookStatsController);
router.get('/aggregated', statsController.getAggregatedStatsController);
router.get('/top', statsController.getTopAudiobooksController);
router.post('/track-demo', statsController.trackDemoPlayController);

export default router;
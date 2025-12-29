import { Router } from 'express';
import * as searchController from '../../controllers/content/searchController';
import { authMiddleware } from '../../middlewares/authMiddleware';
import { isManager } from '../../middlewares/roleMiddleware';

const router = Router();

// Public search endpoints
router.get('/semantic', searchController.semanticSearchController);
router.get('/hybrid', searchController.hybridSearchController);

// Manager-only endpoints
router.post('/index/:id', authMiddleware, isManager, searchController.indexAudiobookController);
router.post('/batch-index', authMiddleware, isManager, searchController.batchIndexController);

export default router;
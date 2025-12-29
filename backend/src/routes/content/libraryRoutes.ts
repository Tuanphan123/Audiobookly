import { Router } from 'express';
import * as libraryController from '../../controllers/content/libraryController';
import { authMiddleware } from '../../middlewares/authMiddleware';

const router = Router();

router.use(authMiddleware);

router.get('/', libraryController.getLibraryController);

export default router;
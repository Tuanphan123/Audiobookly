import { Router } from 'express';
import * as staticPageController from '../../controllers/management/adminStaticPageController';

const router = Router();

router.get('/:slug', staticPageController.getStaticPageBySlugController);

export default router;
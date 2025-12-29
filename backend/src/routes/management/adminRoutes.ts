import { Router } from 'express';
import * as adminController from '../../controllers/management/adminUserController';
import * as adminContentController from '../../controllers/management/adminContentController';
import * as staticPageController from '../../controllers/management/adminStaticPageController';
import { authMiddleware } from '../../middlewares/authMiddleware';
import { adminMiddleware } from '../../middlewares/adminMiddleware';

const router = Router();

router.use(authMiddleware);
router.use(adminMiddleware);

// User management
router.get('/users', adminController.getUsersController);
router.get('/users/export', adminController.exportUsersController);
router.get('/users/:userId', adminController.getUserDetailController);
router.post('/users/:userId/impersonate', adminController.impersonateUserController);
router.patch('/users/:userId/status', adminController.updateUserStatusController);
router.patch('/users/:userId/role', adminController.updateUserRoleController);

// Content management
router.get('/submissions', adminContentController.getPendingSubmissionsController);
router.patch('/submissions/:submissionId/review', adminContentController.reviewSubmissionController);
router.get('/audiobooks', adminContentController.getAudiobooksForManagementController);
// ✅ THÊM ROUTE XÓA AUDIOBOOK
router.delete('/audiobooks/:audiobookId', adminContentController.deleteAudiobookController);

// Genre management
router.get('/genres', adminContentController.getAllGenresController);
router.post('/genres', adminContentController.createGenreController);
router.patch('/genres/:genreId', adminContentController.updateGenreController);
router.delete('/genres/:genreId', adminContentController.deleteGenreController);

// Static pages management
router.get('/pages', staticPageController.getAllStaticPagesController);
router.post('/pages', staticPageController.createStaticPageController);
router.patch('/pages/:pageId', staticPageController.updateStaticPageController);
router.delete('/pages/:pageId', staticPageController.deleteStaticPageController);

export default router;
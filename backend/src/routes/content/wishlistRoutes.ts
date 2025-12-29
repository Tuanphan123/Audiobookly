import { Router } from 'express';
import * as wishlistController from '../../controllers/content/wishlistController';
import { authMiddleware } from '../../middlewares/authMiddleware';

const router = Router();

router.get('/shared/:token', wishlistController.getSharedWishlistController);

router.use(authMiddleware);

router.get('/', wishlistController.getWishlistController);
router.post('/add', wishlistController.addToWishlistController);
router.delete('/item/:id', wishlistController.removeFromWishlistController);
router.put('/item/:id/notification', wishlistController.toggleNotificationController);
router.post('/share', wishlistController.generateShareLinkController);
router.delete('/share', wishlistController.revokeShareLinkController);
router.get('/alerts', wishlistController.getPriceAlertsController);
router.put('/alerts/:id/read', wishlistController.markAlertAsReadController);

export default router;
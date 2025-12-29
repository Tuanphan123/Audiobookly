import { Router } from 'express';
import * as cartController from '../../controllers/commerce/cartController';
import { authMiddleware } from '../../middlewares/authMiddleware';

const router = Router();

// Tất cả routes đều cần auth
router.use(authMiddleware);

// GET routes
router.get('/', cartController.getCartController);
router.get('/summary', cartController.getCartSummaryController);

// POST routes
router.post('/add', cartController.addToCartController);

// PUT routes
router.put('/item/:id', cartController.updateCartItemController);

// DELETE routes
router.delete('/item/:id', cartController.removeFromCartController);
router.delete('/clear', cartController.clearCartController);

export default router;
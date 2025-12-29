import { Router } from 'express';
import * as authorController from '../../controllers/auth/authorController';
import { authMiddleware } from '../../middlewares/authMiddleware';
import { isAuthor } from '../../middlewares/roleMiddleware';
import { uploadProfileImage, uploadAvatar } from '../../config/multer'; // ✅ Import uploadAvatar

const router = Router();

// Register as author
router.post('/register', 
    authMiddleware, 
    authorController.registerAuthorController
);

// Get author profile
router.get('/profile', 
    authMiddleware, 
    isAuthor, 
    authorController.getAuthorProfileController
);

// Update author profile
router.put('/profile', 
    authMiddleware, 
    isAuthor, 
    uploadProfileImage, 
    authorController.updateAuthorProfileController
);

// ✅ Upload avatar
router.post('/avatar', 
    authMiddleware, 
    isAuthor, 
    uploadAvatar, // ✅ Đã import từ multer
    authorController.uploadAvatarController
);

export default router;
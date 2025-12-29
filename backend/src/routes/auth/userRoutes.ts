import { Router } from 'express';
import * as userController from '../../controllers/auth/userController';
import { authMiddleware } from '../../middlewares/authMiddleware';
import multer from 'multer';
import path from 'path';
import { v4 as uuidv4 } from 'uuid';
import fs from 'fs';

const router = Router();

// Setup multer for avatar upload
const uploadDir = 'uploads';
const avatarDir = path.join(uploadDir, 'images');

if (!fs.existsSync(avatarDir)) {
    fs.mkdirSync(avatarDir, { recursive: true });
}

const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, avatarDir);
    },
    filename: (req, file, cb) => {
        const uniqueName = `${uuidv4()}${path.extname(file.originalname)}`;
        cb(null, uniqueName);
    }
});

const fileFilter = (req: any, file: Express.Multer.File, cb: multer.FileFilterCallback) => {
    const allowedTypes = ['image/jpeg', 'image/png', 'image/jpg', 'image/webp'];
    if (allowedTypes.includes(file.mimetype)) {
        cb(null, true);
    } else {
        cb(new Error('Invalid image format. Only JPEG, PNG, JPG, WEBP allowed'));
    }
};

const uploadAvatar = multer({
    storage,
    fileFilter,
    limits: { fileSize: 5 * 1024 * 1024 } // 5MB
}).single('avatar');

router.use(authMiddleware);

router.get('/profile', userController.getProfileController);
router.put('/profile', uploadAvatar, userController.updateProfileController);
router.put('/password', userController.changePasswordController);

export default router;
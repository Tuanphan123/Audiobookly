import { Router } from 'express';
import { authMiddleware } from '../../middlewares/authMiddleware';
import multer from 'multer';
import path from 'path';
import * as reviewController from '../../controllers/content/reviewController';

const router = Router();

// ✅ Khởi tạo multer upload middleware
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, 'uploads/reviews/');
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, file.fieldname + '-' + uniqueSuffix + path.extname(file.originalname));
  }
});

const fileFilter = (req: any, file: Express.Multer.File, cb: multer.FileFilterCallback) => {
  // Cho phép images
  if (file.fieldname === 'images') {
    if (file.mimetype.startsWith('image/')) {
      cb(null, true);
    } else {
      cb(new Error('Only image files are allowed for images field'));
    }
  }
  // Cho phép videos
  else if (file.fieldname === 'videos') {
    if (file.mimetype.startsWith('video/')) {
      cb(null, true);
    } else {
      cb(new Error('Only video files are allowed for videos field'));
    }
  }
  else {
    cb(null, false);
  }
};

const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 50 * 1024 * 1024, // 50MB max
    files: 7 // max 5 images + 2 videos
  }
});

// ==================== ROUTES ====================

// Áp dụng authMiddleware cho tất cả routes
router.use(authMiddleware);

// POST /api/customer/reviews - Tạo review mới
router.post(
  '/',
  upload.fields([
    { name: 'images', maxCount: 5 },
    { name: 'videos', maxCount: 2 }
  ]),
  reviewController.createReviewController
);

// PUT /api/customer/reviews/:id - Cập nhật review
router.put(
  '/:id',
  upload.fields([
    { name: 'images', maxCount: 5 },
    { name: 'videos', maxCount: 2 }
  ]),
  reviewController.updateReviewController
);

// DELETE /api/customer/reviews/:id - Xóa review
router.delete('/:id', reviewController.deleteReviewController);

// GET /api/customer/reviews/audiobook/:audiobookId - Lấy reviews của audiobook
router.get('/audiobook/:audiobookId', reviewController.getAudiobookReviewsController);

// GET /api/customer/reviews/my-reviews - Lấy reviews của user
router.get('/my-reviews', reviewController.getUserReviewsController);

// POST /api/customer/reviews/:id/like - Like review
router.post('/:id/like', reviewController.likeReviewController);

// DELETE /api/customer/reviews/:id/like - Unlike review
router.delete('/:id/like', reviewController.unlikeReviewController);

// POST /api/customer/reviews/:id/reply - Reply to review
router.post('/:id/reply', reviewController.replyToReviewController);

// PUT /api/customer/reviews/reply/:id - Update reply
router.put('/reply/:id', reviewController.updateReplyController);

// DELETE /api/customer/reviews/reply/:id - Delete reply
router.delete('/reply/:id', reviewController.deleteReplyController);

// GET /api/customer/reviews/:id/replies - Get review replies
router.get('/:id/replies', reviewController.getReviewRepliesController);

// POST /api/customer/reviews/:id/report - Report review
router.post('/:id/report', reviewController.reportReviewController);

export default router;
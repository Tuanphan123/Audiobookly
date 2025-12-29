import { Router } from 'express';
import { authMiddleware } from '../../middlewares/authMiddleware';
import { isAuthor } from '../../middlewares/roleMiddleware';
import { uploadAll, uploadChunk } from '../../config/multer';
import * as authorContentController from '../../controllers/management/authorContentController'
import * as audiobookController from '../../controllers/content/audiobookController'

const router = Router();

router.get('/', audiobookController.getAllAudiobooksController);
router.get('/genres', audiobookController.getGenresController);

// ✅ THÊM DÒNG NÀY - ĐẶT TRƯỚC CÁC ROUTE /:id
router.get('/author/:authorName', audiobookController.getAudiobooksByAuthorController);

router.post('/upload-chunk', authMiddleware, isAuthor, uploadChunk, authorContentController.uploadChunkController);
router.post('/upload-merge', authMiddleware, isAuthor, authorContentController.mergeChunksController);

router.get('/my-books', authMiddleware, isAuthor, authorContentController.getMyAudiobooksController);
router.post('/', authMiddleware, isAuthor, uploadAll, authorContentController.createAudiobookController);
router.get('/:id/stream-demo', audiobookController.streamDemoAudioController);
router.get('/:id', audiobookController.getAudiobookByIdController);
router.get('/:id/stream', authMiddleware, audiobookController.streamAudioController);
router.get('/:id/stream-url', authMiddleware, audiobookController.getStreamUrlController);
router.get('/:id/access', authMiddleware, audiobookController.getAudiobookAccessController);
router.get('/:id/chapters/:chapterId/stream', authMiddleware, audiobookController.streamChapterAudioController);

router.put('/:id', authMiddleware, isAuthor, uploadAll, authorContentController.updateAudiobookController);
router.post('/:id/listen', authMiddleware, audiobookController.incrementListenController);
router.post('/:id/log-play-demo', authMiddleware, audiobookController.logPlayDemoController);
router.delete('/:id', authMiddleware, isAuthor, authorContentController.deleteAudiobookController);
router.post('/upload-chapter', authMiddleware, isAuthor, uploadAll, authorContentController.uploadSingleChapterController);

router.post('/merge-chunks', authMiddleware, isAuthor, authorContentController.mergeChunksController);
export default router;
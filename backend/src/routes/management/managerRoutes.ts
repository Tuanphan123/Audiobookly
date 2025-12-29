import { Router } from 'express';
import * as managerContentController from '../../controllers/management/managerContentController';
import * as audiobookController from '../../controllers/content/audiobookController';
import * as authorContentController from '../../controllers/management/authorContentController';
import * as customerController from '../../controllers/auth/customerController';
import * as managerChatController from '../../controllers/management/managerChatController';
import { authMiddleware } from '../../middlewares/authMiddleware';
import { isManager } from '../../middlewares/roleMiddleware';
import { uploadAll } from '../../config/multer';
import * as analyticsController from '../../controllers/management/managerAnalyticsController';
import * as statsController from '../../controllers/management/managerStatsController';
import * as managerOrderController from '../../controllers/management/managerOrderController';
import * as managerReviewController from '../../controllers/management/managerReviewController';
import * as reviewController from '../../controllers/content/reviewController';
import * as managerAudiobookController from '../../controllers/management/managerAudiobookController';

const router = Router();

router.use(authMiddleware, isManager);

// CHAT SUPPORT
router.get('/chat/conversations', managerChatController.getConversationsController);
router.get('/chat/:type/:id/messages', managerChatController.getMessagesController);
router.post('/chat/:type/:id/reply', managerChatController.sendReplyController);
router.get('/chat/stats', managerChatController.getChatStatsController);

// ===== ✅ AUDIOBOOK APPROVAL & MANAGEMENT =====
// ⚠️ ĐẶT ROUTES CỤ THỂ TRƯỚC (stats, pending, approve, reject)
router.get('/audiobooks/stats', managerAudiobookController.getAudiobookStatsController);
router.get('/audiobooks/pending', managerAudiobookController.getPendingAudiobooksController);
router.patch('/audiobooks/:id/approve', managerAudiobookController.approveAudiobookController);
router.patch('/audiobooks/:id/reject', managerAudiobookController.rejectAudiobookController);

// ⚠️ ĐẶT ROUTES GENERIC SAU (để tránh conflict)
router.get('/audiobooks', managerAudiobookController.getAllAudiobooksForManagerController);
router.post('/audiobooks', uploadAll, authorContentController.createAudiobookController);
router.put('/audiobooks/:id', uploadAll, authorContentController.updateAudiobookController);
router.delete('/audiobooks/:id', authorContentController.deleteAudiobookController);

// Customer Management
router.get('/customers', customerController.getAllCustomersController);
router.get('/customers/stats', customerController.getCustomerStatsController);
router.get('/customers/export', customerController.exportCustomersController);
router.get('/customers/:id', customerController.getCustomerDetailController);
router.get('/customers/:id/orders', customerController.getCustomerOrdersController);
router.put('/customers/:id/status', customerController.updateCustomerStatusController);
router.post('/customers/:id/send-email', customerController.sendCustomerEmailController);

// Activity Logs
router.get('/logs', managerContentController.getActivityLogsController);
router.get('/logs/me', managerContentController.getMyActivityLogsController);

// Statistics
router.get('/stats', managerContentController.getStatsController);

// Analytics
router.get('/analytics/dashboard', analyticsController.getDashboardController);
router.get('/analytics/funnel', analyticsController.getConversionFunnelController);
router.get('/analytics/retention', analyticsController.getRetentionReportController);
router.get('/analytics/chatbot', analyticsController.getChatbotAnalyticsController);
router.get('/analytics/top-audiobooks', analyticsController.getTopPerformingAudiobooksController);

// Stats
router.get('/stats/audiobooks', statsController.getAudiobookStatsController);
router.get('/stats/aggregated', statsController.getAggregatedStatsController);
router.get('/stats/top', statsController.getTopAudiobooksController);

// Orders
router.get('/orders/export', managerOrderController.exportOrdersController);
router.get('/orders/stats', managerOrderController.getOrderStatsController);
router.get('/orders', managerOrderController.getAllOrdersController);
router.get('/orders/:id', managerOrderController.getOrderDetailController);
router.put('/orders/:id/status', managerOrderController.updateOrderStatusController);

// ===== ✅ REVIEW MANAGEMENT - THỨ TỰ QUAN TRỌNG =====
// 1️⃣ Routes cụ thể phải đặt TRƯỚC
router.get('/reviews/stats', managerReviewController.getReviewStatsForManagerController);
router.get('/reviews/all', managerReviewController.getAllReviewsController);
router.delete('/reviews/cleanup/invalid', managerReviewController.cleanupInvalidReviewsController);

// 2️⃣ Routes reports
router.get('/reports', managerReviewController.getAllReportsController);
router.get('/reports/:id', managerReviewController.getReportDetailController);
router.put('/reports/:id/status', managerReviewController.updateReportStatusController);

// 3️⃣ Routes xóa review - ĐẶT CUỐI CÙNG
router.delete('/reviews/:reviewId', managerReviewController.deleteReviewDirectController);

export default router;
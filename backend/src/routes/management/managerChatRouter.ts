
import { Router } from 'express';
import * as managerChatController from '../../controllers/management/managerChatController';
import { authMiddleware } from '../../middlewares/authMiddleware';
import { isManager } from '../../middlewares/roleMiddleware';

const router = Router();

// Tất cả routes đều yêu cầu Manager auth
router.use(authMiddleware, isManager);

// GET /api/manager/chat/conversations - Lấy danh sách conversation
router.get('/conversations', managerChatController.getConversationsController);

// GET /api/manager/chat/:type/:id/messages - Lấy messages
router.get('/:type/:id/messages', managerChatController.getMessagesController);

// POST /api/manager/chat/:type/:id/reply - Gửi reply
router.post('/:type/:id/reply', managerChatController.sendReplyController);

// GET /api/manager/chat/stats - Thống kê
router.get('/stats', managerChatController.getChatStatsController);

export default router;

// ==================== THÊM VÀO app.ts ====================
/*
import managerChatRoutes from './routes/social/managerChatRoutes';

app.use('/api/manager/chat', managerChatRoutes);
*/
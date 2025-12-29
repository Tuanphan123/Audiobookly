import { Request, Response } from 'express';
import * as managerChatService from '../../services/management/chatbotTrackingService';
import logger from '../../config/logger';

export const getConversationsController = async (req: Request, res: Response) => {
  try {
    const { search } = req.query;
    logger.info(`📋 Manager requesting conversations, search: ${search || 'none'}`);
    
    const conversations = await managerChatService.getAllConversations(search as string);

    res.json({
      success: true,
      data: conversations
    });
  } catch (error: any) {
    logger.error('❌ Failed to get conversations:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Failed to get conversations'
    });
  }
};

export const getMessagesController = async (req: Request, res: Response) => {
  try {
    const { type, id } = req.params;
    const { limit } = req.query;

    logger.info(`📨 Manager requesting messages for ${type}:${id}`);

    if (!id) {
      return res.status(400).json({
        success: false,
        message: 'Conversation ID is required'
      });
    }

    if (type !== 'user' && type !== 'guest') {
      return res.status(400).json({
        success: false,
        message: 'Invalid conversation type. Must be "user" or "guest"'
      });
    }

    const messages = await managerChatService.getConversationMessages(
      type,
      id,
      limit ? parseInt(limit as string) : 50
    );

    logger.info(`✅ Sent ${messages.length} messages to manager`);

    res.json({
      success: true,
      data: messages
    });
  } catch (error: any) {
    logger.error('❌ Failed to get messages:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Failed to get messages'
    });
  }
};

export const sendReplyController = async (req: Request, res: Response) => {
  try {
    const { type, id } = req.params;
    const { content } = req.body;
    const managerId = (req as any).user?.id || (req as any).user?._id || (req as any).user?.userId;

    logger.info(`💬 Manager ${managerId} replying to ${type}:${id}`);

    if (!managerId) {
      logger.error('❌ No manager ID found in request');
      return res.status(401).json({
        success: false,
        message: 'Unauthorized: Manager ID not found'
      });
    }

    if (!content || content.trim().length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Content is required'
      });
    }

    if (type !== 'user' && type !== 'guest') {
      return res.status(400).json({
        success: false,
        message: 'Invalid conversation type. Must be "user" or "guest"'
      });
    }

    const io = (req as any).app.get('io');

    if (!io) {
      logger.warn('⚠️ Socket.IO instance not found in app');
    }

    const message = await managerChatService.sendManagerReply(
      type,
      id!,
      managerId.toString(),
      content,
      io
    );

    logger.info(`✅ Manager reply sent successfully`);

    res.json({
      success: true,
      data: message,
      message: 'Reply sent successfully'
    });
  } catch (error: any) {
    logger.error('❌ Failed to send reply:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Failed to send reply'
    });
  }
};

export const getChatStatsController = async (req: Request, res: Response) => {
  try {
    logger.info('📊 Manager requesting chat stats');
    
    const stats = await managerChatService.getChatStats();

    res.json({
      success: true,
      data: stats
    });
  } catch (error: any) {
    logger.error('❌ Failed to get stats:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Failed to get stats'
    });
  }
};
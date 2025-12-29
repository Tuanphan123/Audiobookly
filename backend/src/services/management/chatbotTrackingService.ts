import ChatbotMessage from '../../models/social/ChatbotMessage';
import User from '../../models/user/User';
import mongoose from 'mongoose';
import logger from '../../config/logger';

// ✅ Lấy tất cả conversations - FIXED FORMAT
export const getAllConversations = async (search?: string) => {
  try {
    const pipeline: any[] = [
      {
        $sort: { createdAt: -1 }
      },
      {
        $group: {
          _id: {
            userId: '$userId',
            guestId: '$guestId'
          },
          lastMessage: { $first: '$$ROOT' },
          messageCount: { $sum: 1 },
          unreadCount: {
            $sum: {
              $cond: [
                {
                  $and: [
                    { $in: ['$sender', ['user', 'guest']] },
                    { $eq: ['$hasManagerReplied', false] }
                  ]
                },
                1,
                0
              ]
            }
          }
        }
      },
      {
        $sort: { 'lastMessage.createdAt': -1 }
      }
    ];

    const conversations = await ChatbotMessage.aggregate(pipeline);

    const enriched = await Promise.all(
      conversations.map(async (conv) => {
        let name = 'Unknown';
        let email = '';
        let type: 'user' | 'guest' = 'guest';
        let userId = undefined;
        let guestId = undefined;

        if (conv._id.userId) {
          type = 'user';
          userId = conv._id.userId.toString();
          const user = await User.findById(conv._id.userId).select('name email');
          if (user) {
            name = user.name;
            email = user.email;
          }
        } else if (conv._id.guestId) {
          type = 'guest';
          guestId = conv._id.guestId;
          name = conv.lastMessage.senderName || 'Guest User';
          email = conv.lastMessage.senderEmail || '';
        }

        // Search filter
        if (search) {
          const searchLower = search.toLowerCase();
          if (
            !name.toLowerCase().includes(searchLower) &&
            !email.toLowerCase().includes(searchLower) &&
            !conv.lastMessage.content.toLowerCase().includes(searchLower)
          ) {
            return null;
          }
        }

        // ✅ FIX: Return string for lastMessage, not object
        return {
          _id: conv._id.userId?.toString() || conv._id.guestId || 'unknown',
          type,
          userId,
          guestId,
          name,
          email,
          lastMessage: conv.lastMessage.content, // ← STRING only
          lastMessageAt: conv.lastMessage.createdAt,
          unreadCount: conv.unreadCount,
          status: conv.unreadCount > 0 ? 'active' : 'resolved'
        };
      })
    );

    const filtered = enriched.filter(Boolean);
    logger.info(`📋 Found ${filtered.length} conversations`);
    return filtered;
  } catch (error: any) {
    logger.error('❌ Failed to get conversations:', error);
    throw new Error(`Failed to get conversations: ${error.message}`);
  }
};

// ✅ Lấy messages của một conversation
export const getConversationMessages = async (
  type: 'user' | 'guest',
  id: string,
  limit: number = 50
) => {
  try {
    const query = type === 'user' ? { userId: id } : { guestId: id };

    const messages = await ChatbotMessage.find(query)
      .sort({ createdAt: 1 })
      .limit(limit)
      .lean();

    logger.info(`📨 Retrieved ${messages.length} messages for ${type}:${id}`);
    return messages;
  } catch (error: any) {
    logger.error('❌ Failed to get messages:', error);
    throw new Error(`Failed to get messages: ${error.message}`);
  }
};

// ✅ Manager gửi reply
export const sendManagerReply = async (
  type: 'user' | 'guest',
  conversationId: string,
  managerId: string,
  content: string,
  io?: any
) => {
  try {
    logger.info(`💬 Saving manager reply to ${type}:${conversationId}`);

    const messageData: any = {
      content: content.trim(),
      sender: 'manager',
      createdAt: new Date()
    };

    if (type === 'user') {
      messageData.userId = new mongoose.Types.ObjectId(conversationId);
    } else {
      messageData.guestId = conversationId;
    }

    const message = await ChatbotMessage.create(messageData);
    logger.info(`✅ Manager message saved: ${message._id}`);

    // ✅ CẬP NHẬT TẤT CẢ TIN NHẮN TRONG CONVERSATION
    const updateQuery = type === 'user'
      ? { userId: conversationId }
      : { guestId: conversationId };

    const updateResult = await ChatbotMessage.updateMany(
      updateQuery,
      { $set: { hasManagerReplied: true } }
    );

    logger.info(`✅ Updated ${updateResult.modifiedCount} messages with hasManagerReplied flag`);

    // ✅ EMIT VÀO ROOM CỤ THỂ (Real-time)
    if (io) {
      const roomName = `${type}:${conversationId}`;
      io.to(roomName).emit('new_message', {
        _id: message._id,
        content: message.content,
        sender: 'manager',
        senderModel: 'Manager',
        timestamp: message.createdAt
      });
      logger.info(`📡 Emitted new_message to room ${roomName}`);
    } else {
      logger.warn('⚠️ Socket.IO not available, customer will not receive real-time update');
    }

    return message;
  } catch (error: any) {
    logger.error('❌ Failed to send reply:', error);
    throw new Error(`Failed to send reply: ${error.message}`);
  }
};

// ✅ Thống kê
export const getChatStats = async () => {
  try {
    const now = new Date();
    const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate());

    const [totalMessages, todayMessages, uniqueUsers, uniqueGuests] = await Promise.all([
      ChatbotMessage.countDocuments(),
      ChatbotMessage.countDocuments({ createdAt: { $gte: startOfDay } }),
      ChatbotMessage.distinct('userId', { userId: { $exists: true } }),
      ChatbotMessage.distinct('guestId', { guestId: { $exists: true } })
    ]);

    const stats = {
      totalMessages,
      todayMessages,
      totalConversations: uniqueUsers.length + uniqueGuests.length,
      userConversations: uniqueUsers.length,
      guestConversations: uniqueGuests.length
    };

    logger.info('📊 Chat stats:', stats);
    return stats;
  } catch (error: any) {
    logger.error('❌ Failed to get stats:', error);
    throw new Error(`Failed to get stats: ${error.message}`);
  }
};
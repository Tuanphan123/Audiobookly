import { Server as SocketIOServer, Socket } from 'socket.io';
import { Server as HTTPServer } from 'http';
import jwt from 'jsonwebtoken';
import ChatbotMessage from '../models/social/ChatbotMessage';
import logger from './logger';
import { JWT_CONFIG } from './jwt';

interface AuthenticatedSocket extends Socket {
  userId?: string;
  guestId?: string;
  isGuest?: boolean;
  userRole?: string;
}

export const initializeSocket = (httpServer: HTTPServer) => {
  const io = new SocketIOServer(httpServer, {
    cors: {
      origin: [
        'http://localhost:3000',
        'http://localhost:5173',
        'http://127.0.0.1:5173',
        'http://127.0.0.1:3000',
        process.env.CLIENT_URL || 'http://localhost:5173'
      ],
      methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
      credentials: true,
      allowedHeaders: ['Content-Type', 'Authorization']
    },
    transports: ['websocket', 'polling'],
    allowEIO3: true,
    path: '/socket.io',
    pingTimeout: 60000,
    pingInterval: 25000,
    upgradeTimeout: 30000,
    maxHttpBufferSize: 1e6,
    serveClient: false,
    connectTimeout: 45000
  });

  // ✅ Middleware xác thực
  io.use((socket: AuthenticatedSocket, next) => {
    try {
      const token = socket.handshake.auth?.token;
      const guestId = socket.handshake.query?.guestId as string;

      logger.info('🔐 Socket connection attempt:', {
        socketId: socket.id,
        hasToken: !!token,
        hasGuestId: !!guestId,
        transport: socket.conn.transport.name
      });

      if (token) {
        try {
          // ✅ DEBUG: Log token trước khi verify
          console.log('🔐 TOKEN RECEIVED:', {
            tokenLength: token.length,
            tokenStart: token.substring(0, 20) + '...',
            tokenEnd: '...' + token.substring(token.length - 20),
            secretInUse: 'JWT_CONFIG.ACCESS_SECRET'
          });

          const decoded: any = jwt.verify(token, JWT_CONFIG.ACCESS_SECRET);
          // ✅ DEBUG: In toàn bộ JWT decoded
          console.log('🔐 FULL JWT DECODED:', JSON.stringify(decoded, null, 2));
          socket.userId = decoded.userId || decoded.id || decoded._id || decoded.sub;
          socket.userRole = decoded.role;

          if (socket.userId) {
            socket.isGuest = false;
            logger.info(`✅ User authenticated: ${socket.userId} (${socket.userRole})`);

            // ✅ DEBUG: Log decoded JWT
            console.log('🔑 JWT Decoded:', {
              userId: socket.userId,
              role: socket.userRole,
              fullDecoded: decoded
            });

            return next();
          }
        } catch (jwtError: any) {
          // ✅ LOG CHI TIẾT LỖI JWT
          console.error('❌ JWT VERIFICATION ERROR:', {
            name: jwtError.name,
            message: jwtError.message,
            expiredAt: jwtError.expiredAt,
            tokenProvided: !!token
          });
          logger.warn('⚠️ JWT verification failed:', jwtError.message);
        }
      }

      if (guestId && guestId.startsWith('guest_')) {
        socket.guestId = guestId;
        socket.isGuest = true;
        logger.info(`✅ Guest connected: ${guestId}`);
        return next();
      }

      const autoGuestId = `guest_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      socket.guestId = autoGuestId;
      socket.isGuest = true;
      logger.info(`✅ Auto-created guest: ${autoGuestId}`);
      return next();

    } catch (error: any) {
      logger.error('❌ Socket middleware error:', error);
      const fallbackGuestId = `guest_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      socket.guestId = fallbackGuestId;
      socket.isGuest = true;
      logger.info(`✅ Fallback guest created: ${fallbackGuestId}`);
      return next();
    }
  });

  io.engine.on('connection_error', (err) => {
    logger.error('🔥 Engine connection error:', {
      code: err.code,
      message: err.message,
      context: err.context
    });
  });

  io.on('connection', (socket: AuthenticatedSocket) => {
    const identifier = socket.isGuest ? socket.guestId : socket.userId;
    const userType = socket.isGuest ? 'Guest' : 'User';

    logger.info(`✅ ${userType} connected: ${identifier} (${socket.id})`);

    // ✅ DEBUG: Log trước khi join room
    console.log('🔍 ABOUT TO JOIN ROOM:', {
      isGuest: socket.isGuest,
      userId: socket.userId,
      guestId: socket.guestId,
      identifier: identifier
    });

    // ✅ CRITICAL: JOIN CONVERSATION ROOM
    // Mỗi user/guest có room riêng: user:{userId} hoặc guest:{guestId}
    if (!socket.isGuest && socket.userId) {
      const roomName = `user:${socket.userId}`;
      socket.join(roomName);
      logger.info(`🏠 User joined room: ${roomName}`);
      // ✅ Verify đã join room
      console.log('✅ ROOMS AFTER JOIN:', Array.from(socket.rooms));
    } else if (socket.isGuest && socket.guestId) {
      const roomName = `guest:${socket.guestId}`;
      socket.join(roomName);
      logger.info(`🏠 Guest joined room: ${roomName}`);
      // ✅ Verify đã join room
      console.log('✅ ROOMS AFTER JOIN:', Array.from(socket.rooms));
    }

    // ✅ MANAGER JOIN GLOBAL ROOM để nhận notifications
    if (socket.userRole === 'manager' || socket.userRole === 'admin') {
      socket.join('manager-room');
      logger.info(`👔 Manager/Admin joined notification room: ${identifier}`);
    }

    socket.emit('connection_success', {
      identifier,
      userType,
      socketId: socket.id,
      role: socket.userRole
    });

    // ✅ Manager có thể join vào conversation room cụ thể để chat
    socket.on('manager_join_conversation', (data: { type: 'user' | 'guest'; id: string }) => {
      const roomName = `${data.type}:${data.id}`;
      socket.join(roomName);
      logger.info(`👔 Manager joined conversation room: ${roomName}`);
      socket.emit('joined_conversation', { room: roomName, success: true });
    });

    socket.on('manager_leave_conversation', (data: { type: 'user' | 'guest'; id: string }) => {
      const roomName = `${data.type}:${data.id}`;
      socket.leave(roomName);
      logger.info(`👔 Manager left conversation room: ${roomName}`);
    });

    socket.on('get_history', async (data: { userId?: string; guestId?: string }) => {
      try {
        let messages: any[] = [];

        if (data.userId && !socket.isGuest) {
          messages = await ChatbotMessage.find({ userId: data.userId })
            .sort({ createdAt: 1 })
            .limit(50)
            .lean();
        } else if (data.guestId && socket.isGuest) {
          messages = await ChatbotMessage.find({ guestId: data.guestId })
            .sort({ createdAt: 1 })
            .limit(50)
            .lean();
        }

        socket.emit('message_history', messages);
        logger.info(`📜 Sent ${messages.length} messages to ${identifier}`);
      } catch (error: any) {
        logger.error('Failed to get message history:', error);
        socket.emit('message_error', { error: 'Failed to load messages' });
      }
    });

    // ✅ NHẬN TIN NHẮN TỪ CUSTOMER - CHỈ GỬI VÀO ROOM CỤ THỂ
    socket.on('send_message', async (data: {
      content: string;
      sender: string;
      senderModel: 'User' | 'Guest';
      senderName?: string;
      senderEmail?: string;
      timestamp: Date;
    }) => {
      try {
        if (!data.content || data.content.trim().length === 0) {
          socket.emit('message_error', { error: 'Message cannot be empty' });
          return;
        }

        // ✅ KIỂM TRA: Đã có tin nhắn nào trong conversation chưa?
        const conversationQuery = data.senderModel === 'User'
          ? { userId: data.sender }
          : { guestId: data.sender };

        const existingMessages = await ChatbotMessage.find(conversationQuery).lean();
        const hasManagerReplied = existingMessages.some(msg => msg.sender === 'manager');
        const hasBotReplied = existingMessages.some(msg => msg.sender === 'bot');

        // ✅ Lưu tin nhắn customer
        const messageData: any = {
          content: data.content.trim(),
          sender: data.senderModel.toLowerCase(),
          createdAt: data.timestamp
        };

        if (data.senderModel === 'User') {
          messageData.userId = data.sender;
        } else {
          messageData.guestId = data.sender;
          messageData.senderName = data.senderName || 'Guest';
          messageData.senderEmail = data.senderEmail || '';
        }

        const userMessage = await ChatbotMessage.create(messageData);

        // ✅ Gửi vào ROOM để TẤT CẢ clients trong room nhận được
        const roomName = data.senderModel === 'User'
          ? `user:${data.sender}`
          : `guest:${data.sender}`;

        io.to(roomName).emit('new_message', {
          _id: userMessage._id,
          content: userMessage.content,
          sender: data.sender,
          senderModel: data.senderModel,
          timestamp: userMessage.createdAt
        });

        logger.info(`📨 Message sent to room ${roomName}: ${data.content}`);

        // ✅ Gửi notification cho Manager
        io.to('manager-room').emit('new_customer_message', {
          _id: userMessage._id,
          content: userMessage.content,
          sender: data.sender,
          senderModel: data.senderModel,
          senderName: data.senderName,
          senderEmail: data.senderEmail,
          timestamp: userMessage.createdAt,
          conversationId: data.sender,
          conversationType: data.senderModel === 'User' ? 'user' : 'guest'
        });

        // ✅ BOT TỰ ĐỘNG TRẢ LỜI - CHỈ 1 LẦN DUY NHẤT
        // Điều kiện: Manager chưa reply VÀ bot chưa từng reply
        if (!hasManagerReplied && !hasBotReplied) {
          setTimeout(async () => {
            const botResponse = 'Cảm ơn bạn đã liên hệ! Tôi đã ghi nhận tin nhắn của bạn. Đội ngũ hỗ trợ sẽ phản hồi sớm nhất có thể.';

            const botMessageData: any = {
              content: botResponse,
              sender: 'bot',
              createdAt: new Date()
            };

            if (data.senderModel === 'User') {
              botMessageData.userId = data.sender;
            } else {
              botMessageData.guestId = data.sender;
            }

            const botMessage = await ChatbotMessage.create(botMessageData);

            // ✅ Gửi bot reply vào room
            io.to(roomName).emit('new_message', {
              _id: botMessage._id,
              content: botMessage.content,
              sender: 'bot',
              senderModel: 'Bot',
              timestamp: botMessage.createdAt
            });

            logger.info(`🤖 Bot auto-replied ONCE to room ${roomName}`);
          }, 1000);
        } else {
          logger.info(`⏭️ Skipped bot reply - Manager replied: ${hasManagerReplied}, Bot replied: ${hasBotReplied}`);
        }

      } catch (error: any) {
        logger.error('Failed to send message:', error);
        socket.emit('message_error', { error: 'Failed to send message' });
      }
    });

    // ✅ XỬ LÝ KHI MANAGER GỬI REPLY - Gửi vào room cụ thể
    socket.on('manager_reply', async (data: {
      conversationType: 'user' | 'guest';
      conversationId: string;
      content: string;
      managerId: string;
    }) => {
      try {
        // ✅ Lưu tin nhắn của manager
        const managerMessageData: any = {
          content: data.content.trim(),
          sender: 'manager',
          createdAt: new Date()
        };

        if (data.conversationType === 'user') {
          managerMessageData.userId = data.conversationId;
        } else {
          managerMessageData.guestId = data.conversationId;
        }

        const managerMessage = await ChatbotMessage.create(managerMessageData);

        // ✅ CẬP NHẬT FLAG để bot không auto-reply nữa
        const updateQuery = data.conversationType === 'user'
          ? { userId: data.conversationId }
          : { guestId: data.conversationId };

        await ChatbotMessage.updateMany(
          updateQuery,
          { $set: { hasManagerReplied: true } }
        );

        logger.info(`✅ Manager replied to conversation ${data.conversationId}`);

        // ✅ CRITICAL: Chỉ gửi vào ROOM CỤ THỂ của conversation đó
        const roomName = `${data.conversationType}:${data.conversationId}`;

        io.to(roomName).emit('new_message', {
          _id: managerMessage._id,
          content: managerMessage.content,
          sender: 'manager',
          senderModel: 'Manager',
          timestamp: managerMessage.createdAt
        });

        logger.info(`💬 Manager message sent to room ${roomName}`);

        // ✅ Emit success về cho manager
        socket.emit('manager_reply_success', {
          messageId: managerMessage._id,
          conversationId: data.conversationId
        });

      } catch (error: any) {
        logger.error('Failed to send manager reply:', error);
        socket.emit('manager_reply_error', { error: 'Failed to send reply' });
      }
    });

    socket.on('error', (error) => {
      logger.error(`Socket error for ${identifier}:`, error);
      socket.emit('error_notification', {
        message: 'An error occurred. Please try again.'
      });
    });

    socket.on('disconnect', (reason) => {
      logger.info(`❌ ${userType} disconnected: ${identifier} (${reason})`);
    });
  });

  logger.info('🔌 Socket.IO initialized successfully');
  return io;
};
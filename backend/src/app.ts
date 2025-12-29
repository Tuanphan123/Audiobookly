// src/app.ts
// ✅ NOTE: Thêm io binding vào app để manager chat controller có thể sử dụng

import dotenv from 'dotenv';
dotenv.config();

import express from 'express';
import http from 'http';
import path from 'path';
import cors from 'cors';
import { connectDB } from './config/database';
import { loggerMiddleware } from './middlewares/loggerMiddleware';
import { errorHandler } from './middlewares/errorHandler';
import logger from './config/logger';
import cookieParser from 'cookie-parser';
import { sessionMiddleware } from './middlewares/trackingMiddleware';
import { startPriceCheckScheduler } from './services/commerce/wishlistService';
import { initializeSocket } from './config/socketHandler';

import authRoutes from './routes/auth/authRoutes';
import audiobookRoutes from './routes/content/audiobookRoutes';
import cartRoutes from './routes/commerce/cartRoutes';
import orderRoutes from './routes/commerce/orderRoutes';
import paymentRoutes from './routes/commerce/paymentRoutes';
import managerRoutes from './routes/management/managerRoutes';
import userRoutes from './routes/auth/userRoutes';
import searchRoutes from './routes/content/searchRoutes';
import couponRoutes from './routes/commerce/couponRoutes';
import analyticsRoutes from './routes/management/analyticsRoutes';
import statsRoutes from './routes/management/statsRoutes';
import managerOrderRoutes from './routes/management/managerOrderRouters';
import managerCouponRoutes from './routes/management/managerCouponRouters';
import wishlistRoutes from './routes/content/wishlistRoutes';
import reviewRoutes from './routes/content/reviewRoutes';
import notificationRoutes from './routes/management/managerNotificationRoutes';
import adminRoutes from './routes/management/adminRoutes';
import staticPageRoutes from './routes/content/staticPageRoutes';
import authorRoutes from './routes/auth/authorRoutes';
import { staticFileLogger } from './middlewares/staticFileLogger';
import libraryRoutes from './routes/content/libraryRoutes';
import managerReviewRoutes from './routes/management/managerReviewRoutes';
import customerReviewRoutes from './routes/content/customerReviewRoutes';
import customerNotificationRoutes from './routes/content/customerNotificationRoutes';

const app = express();
const httpServer = http.createServer(app);

app.set('trust proxy', true);

app.use(cors({
  origin: [
    'http://localhost:3000',
    'http://localhost:5173',
    process.env.CLIENT_URL || 'http://localhost:5173'
  ],
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'Cookie']
}));

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());
app.use(sessionMiddleware);

// ✅ KHỞI TẠO SOCKET.IO VÀ BIND VÀO APP
const io = initializeSocket(httpServer);
app.set('io', io); // ✅ NOTE: Bind io vào app để các controller có thể sử dụng

app.use(staticFileLogger);
app.use('/uploads', express.static('uploads'));
app.use(loggerMiddleware);

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/audiobooks', audiobookRoutes);
app.use('/api/notifications', customerNotificationRoutes);
app.use('/api/cart', cartRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/payments', paymentRoutes);
app.use('/api/manager', managerRoutes);
app.use('/api/manager/notifications', notificationRoutes);
app.use('/api/search', searchRoutes);
app.use('/api/coupon', couponRoutes);
app.use('/api/manager', managerCouponRoutes);
app.use('/api/analytics', analyticsRoutes);
app.use('/api/stats', statsRoutes);
app.use('/api/manager', managerOrderRoutes);
app.use('/api/wishlist', wishlistRoutes);
app.use('/api/reviews', reviewRoutes);
app.use('/api/uploads', express.static('uploads'));
app.use('/api/images', express.static('uploads/images'));
app.use('/api/admin', adminRoutes);
app.use('/api/pages', staticPageRoutes);
app.use('/api/author', authorRoutes);
app.use('/api/library', libraryRoutes);
app.use('/api/manager/reviews', managerReviewRoutes);
app.use('/api/customer/reviews', customerReviewRoutes);

app.use('/uploads', express.static(path.join(process.cwd(), 'uploads')));

app.use(errorHandler);

const PORT = process.env.PORT || 5000;

connectDB().then(() => {
  httpServer.listen(PORT, () => {
    logger.info(`🚀 Server running on port ${PORT}`);
    logger.info(`🔌 Socket.IO ready at http://localhost:${PORT}`);
    startPriceCheckScheduler();
  });
}).catch((err) => {
  logger.error('Failed to connect to database', err);
  process.exit(1);
});

export default app;
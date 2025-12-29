import Notification, { INotification } from '../../models/social/Notification';
import mongoose from 'mongoose';

export const getNotifications = async (
  recipientId: string,
  recipientRole: string,
  limit: number = 10,
  skip: number = 0
) => {
  const notifications = await Notification.find({
    recipientId: new mongoose.Types.ObjectId(recipientId),
    recipientRole
  })
    .sort({ createdAt: -1 })
    .limit(limit)
    .skip(skip)
    .lean();

  const unreadCount = await Notification.countDocuments({
    recipientId: new mongoose.Types.ObjectId(recipientId),
    recipientRole,
    isRead: false
  });

  return { notifications, unreadCount };
};

export const markAsRead = async (notificationId: string, recipientId: string) => {
  const notification = await Notification.findOneAndUpdate(
    {
      _id: new mongoose.Types.ObjectId(notificationId),
      recipientId: new mongoose.Types.ObjectId(recipientId)
    },
    { isRead: true },
    { new: true }
  );

  if (!notification) {
    throw new Error('Notification not found');
  }

  return notification;
};

export const markAllAsRead = async (recipientId: string, recipientRole: string) => {
  const result = await Notification.updateMany(
    {
      recipientId: new mongoose.Types.ObjectId(recipientId),
      recipientRole,
      isRead: false
    },
    { isRead: true }
  );

  return result;
};

export const deleteNotification = async (notificationId: string, recipientId: string) => {
  const notification = await Notification.findOneAndDelete({
    _id: new mongoose.Types.ObjectId(notificationId),
    recipientId: new mongoose.Types.ObjectId(recipientId)
  });

  if (!notification) {
    throw new Error('Notification not found');
  }

  return notification;
};

export const createNotification = async (data: {
  recipientId: string;
  recipientRole: 'customer' | 'author' | 'manager' | 'admin';
  type: 'order' | 'review' | 'audiobook' | 'user' | 'system' | 'report';
  title: string;
  message: string;
  link?: string; // ← THÊM FIELD NÀY
  relatedId?: string;
  relatedModel?: string;
}) => {
  const notification = await Notification.create({
    ...data,
    recipientId: new mongoose.Types.ObjectId(data.recipientId),
    relatedId: data.relatedId ? new mongoose.Types.ObjectId(data.relatedId) : undefined
  });

  return notification;
};
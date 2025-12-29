import type { Response } from 'express';
import { AuthRequest } from '../../middlewares/authMiddleware';
import * as notificationService from '../../services/management/notificationService';

export const getNotificationsController = async (req: AuthRequest, res: Response) => {
  try {
    const limit = parseInt(req.query.limit as string) || 10;
    const skip = parseInt(req.query.skip as string) || 0;

    if (!req.user?.userId || !req.user?.role) {
      return res.status(401).json({
        success: false,
        message: 'Unauthorized'
      });
    }

    const { notifications, unreadCount } = await notificationService.getNotifications(
      req.user.userId,
      req.user.role,
      limit,
      skip
    );

    res.status(200).json({
      success: true,
      notifications,
      unreadCount,
      total: notifications.length
    });
  } catch (error: any) {
    console.error('Error in getNotificationsController:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Internal server error'
    });
  }
};

export const markAsReadController = async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;

    if (!req.user?.userId) {
      return res.status(401).json({
        success: false,
        message: 'Unauthorized'
      });
    }

    if (!id || !id.match(/^[0-9a-fA-F]{24}$/)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid notification ID'
      });
    }

    const notification = await notificationService.markAsRead(id, req.user.userId);

    res.status(200).json({
      success: true,
      message: 'Notification marked as read',
      data: notification
    });
  } catch (error: any) {
    console.error('Error in markAsReadController:', error);
    
    if (error.message === 'Notification not found') {
      return res.status(404).json({
        success: false,
        message: error.message
      });
    }

    res.status(500).json({
      success: false,
      message: error.message || 'Internal server error'
    });
  }
};

export const markAllAsReadController = async (req: AuthRequest, res: Response) => {
  try {
    if (!req.user?.userId || !req.user?.role) {
      return res.status(401).json({
        success: false,
        message: 'Unauthorized'
      });
    }

    const result = await notificationService.markAllAsRead(req.user.userId, req.user.role);

    res.status(200).json({
      success: true,
      message: 'All notifications marked as read',
      data: {
        modifiedCount: result.modifiedCount
      }
    });
  } catch (error: any) {
    console.error('Error in markAllAsReadController:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Internal server error'
    });
  }
};

export const deleteNotificationController = async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;

    if (!req.user?.userId) {
      return res.status(401).json({
        success: false,
        message: 'Unauthorized'
      });
    }

    if (!id || !id.match(/^[0-9a-fA-F]{24}$/)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid notification ID'
      });
    }

    await notificationService.deleteNotification(id, req.user.userId);

    res.status(200).json({
      success: true,
      message: 'Notification deleted'
    });
  } catch (error: any) {
    console.error('Error in deleteNotificationController:', error);
    
    if (error.message === 'Notification not found') {
      return res.status(404).json({
        success: false,
        message: error.message
      });
    }

    res.status(500).json({
      success: false,
      message: error.message || 'Internal server error'
    });
  }
};
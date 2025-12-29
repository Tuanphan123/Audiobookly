import type { Response } from 'express';
import { AuthRequest } from '../../middlewares/authMiddleware';
import * as wishlistService from '../../services/commerce/wishlistService';
import type { Request } from 'express';
import mongoose from 'mongoose'; 


export const getWishlistController = async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.userId as string;
    const result = await wishlistService.getWishlistWithItems(userId);
    
    res.status(200).json({
      success: true,
      data: result
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

export const addToWishlistController = async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.userId as string;
    const { audiobookId } = req.body;

    // ✅ Log để debug
    console.log('Add to wishlist:', { userId, audiobookId, body: req.body });

    if (!audiobookId) {
      return res.status(400).json({
        success: false,
        message: 'Audiobook ID is required'
      });
    }

    // ✅ Kiểm tra ObjectId hợp lệ
    if (!mongoose.Types.ObjectId.isValid(audiobookId)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid audiobook ID format'
      });
    }

    const item = await wishlistService.addToWishlist(userId, audiobookId);

    res.status(201).json({
      success: true,
      message: 'Added to wishlist',
      data: item
    });
  } catch (error: any) {
    console.error('Add to wishlist error:', error);
    res.status(400).json({
      success: false,
      message: error.message
    });
  }
};

export const removeFromWishlistController = async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.userId as string;
    const itemId = req.params.id as string;
    
    const result = await wishlistService.removeFromWishlist(userId, itemId);
    
    res.status(200).json({
      success: true,
      message: result.message
    });
  } catch (error: any) {
    res.status(404).json({
      success: false,
      message: error.message
    });
  }
};

export const toggleNotificationController = async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.userId as string;
    const itemId = req.params.id as string;
    
    const item = await wishlistService.toggleNotification(userId, itemId);
    
    res.status(200).json({
      success: true,
      message: 'Notification preference updated',
      data: item
    });
  } catch (error: any) {
    res.status(400).json({
      success: false,
      message: error.message
    });
  }
};

export const generateShareLinkController = async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.userId as string;
    const result = await wishlistService.generateShareToken(userId);
    
    res.status(200).json({
      success: true,
      data: result
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

export const getSharedWishlistController = async (req: Request, res: Response) => {
  try {
    const shareToken = req.params.token as string;
    const result = await wishlistService.getSharedWishlist(shareToken);
    
    res.status(200).json({
      success: true,
      data: result
    });
  } catch (error: any) {
    res.status(404).json({
      success: false,
      message: error.message
    });
  }
};

export const revokeShareLinkController = async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.userId as string;
    const result = await wishlistService.revokeShareToken(userId);
    
    res.status(200).json({
      success: true,
      message: result.message
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

export const getPriceAlertsController = async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.userId as string;
    const alerts = await wishlistService.getPriceAlerts(userId);
    
    res.status(200).json({
      success: true,
      data: alerts
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

export const markAlertAsReadController = async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.userId as string;
    const alertId = req.params.id as string;
    
    const alert = await wishlistService.markAlertAsRead(userId, alertId);
    
    res.status(200).json({
      success: true,
      message: 'Alert marked as read',
      data: alert
    });
  } catch (error: any) {
    res.status(404).json({
      success: false,
      message: error.message
    });
  }
};
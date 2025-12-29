import type { Response } from 'express';
import type { AuthRequest } from '../../middlewares/authMiddleware';
import * as cartService from '../../services/commerce/cartService';

export const getCartController = async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.userId as string;
    const result = await cartService.getCart(userId);
    
    res.status(200).json({
      success: true,
      data: result
    });
  } catch (error: any) {
    console.error('Get cart error:', error);
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

export const addToCartController = async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.userId as string;
    const { audiobookId, quantity = 1 } = req.body;

    if (!audiobookId) {
      return res.status(400).json({
        success: false,
        message: 'Audiobook ID is required'
      });
    }

    const sessionId = req.cookies?.sessionId;
    const result = await cartService.addToCart(userId, audiobookId, sessionId, quantity);
    
    // Lấy cart summary mới sau khi add
    const summary = await cartService.getCartSummary(userId);

    res.status(200).json({
      success: true,
      message: result.message,
      data: {
        cartItem: result.cartItem,
        summary
      }
    });
  } catch (error: any) {
    console.error('Add to cart error:', error);
    res.status(400).json({
      success: false,
      message: error.message
    });
  }
};

export const updateCartItemController = async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.userId as string;
    const cartItemId = req.params.id as string;
    const { quantity } = req.body;

    if (!quantity || quantity < 1) {
      return res.status(400).json({
        success: false,
        message: 'Valid quantity is required'
      });
    }

    const result = await cartService.updateCartItem(userId, cartItemId, quantity);
    
    // Lấy cart summary mới
    const summary = await cartService.getCartSummary(userId);

    res.status(200).json({
      success: true,
      message: 'Cart item updated',
      data: {
        cartItem: result,
        summary
      }
    });
  } catch (error: any) {
    console.error('Update cart item error:', error);
    res.status(400).json({
      success: false,
      message: error.message
    });
  }
};

export const removeFromCartController = async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.userId as string;
    const cartItemId = req.params.id as string;

    await cartService.removeFromCart(userId, cartItemId);
    
    // Lấy cart summary mới
    const summary = await cartService.getCartSummary(userId);

    res.status(200).json({
      success: true,
      message: 'Removed from cart',
      data: { summary }
    });
  } catch (error: any) {
    console.error('Remove from cart error:', error);
    res.status(404).json({
      success: false,
      message: error.message
    });
  }
};

export const clearCartController = async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.userId as string;
    await cartService.clearCart(userId);
    
    res.status(200).json({
      success: true,
      message: 'Cart cleared',
      data: {
        summary: {
          totalItems: 0,
          subtotal: 0,
          itemCount: 0
        }
      }
    });
  } catch (error: any) {
    console.error('Clear cart error:', error);
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

export const getCartSummaryController = async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.userId as string;
    const summary = await cartService.getCartSummary(userId);
    
    res.status(200).json({
      success: true,
      data: summary
    });
  } catch (error: any) {
    console.error('Get cart summary error:', error);
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};
import { Request, Response } from 'express';
import VNPayService from '../../services/commerce/vnpayService';
import Order from '../../models/commerce/Order';
import Cart from '../../models/commerce/Cart';
import CartItem from '../../models/commerce/CartItem';
import AccessRight from '../../models/content/AccessRight';
import Audiobook from '../../models/content/Audiobook';

interface AuthRequest extends Request {
  user?: {
    userId: string;
    role: string;
  };
  userId?: string;
}

class PaymentController {
  // ✅ HÀM HỖ TRỢ: Cập nhật thống kê audiobook sau khi mua (với error handling)
  private async updateAudiobookStats(orderId: string) {
    try {
      console.log('📊 Updating audiobook stats for order:', orderId);
      
      const order = await Order.findById(orderId);
      if (!order) {
        console.warn('⚠️ Order not found for stats update:', orderId);
        return;
      }

      if (!order.items || order.items.length === 0) {
        console.warn('⚠️ No items in order:', orderId);
        return;
      }

      // Cập nhật từng audiobook trong order
      for (const item of order.items) {
        try {
          if (!item.audiobookId) {
            console.warn('⚠️ Invalid audiobookId in order item');
            continue;
          }

          const updateResult = await Audiobook.findByIdAndUpdate(
            item.audiobookId,
            {
              $inc: {
                totalListens: 1,      // Tăng 1 lượt nghe = 1 lượt mua
                revenue: item.price   // Cộng giá vào doanh thu
              }
            },
            { new: true } // Trả về document sau khi update
          );

          if (updateResult) {
            console.log(`✅ Updated stats for audiobook ${item.audiobookId}:`, {
              totalListens: updateResult.totalListens,
              revenue: updateResult.revenue
            });
          } else {
            console.warn(`⚠️ Audiobook not found: ${item.audiobookId}`);
          }
        } catch (itemError) {
          console.error(`❌ Error updating audiobook ${item.audiobookId}:`, itemError);
          // Continue với item tiếp theo
        }
      }
    } catch (error) {
      console.error('❌ Error in updateAudiobookStats:', error);
      // Không throw error để không làm gián đoạn luồng thanh toán
    }
  }

  // Tạo URL thanh toán VNPay
  async createVNPayPayment(req: AuthRequest, res: Response) {
    try {
      const { orderId, locale = 'vn' } = req.body;
      const ipAddr = (req.headers['x-forwarded-for'] as string) || 
                     req.socket.remoteAddress || 
                     '127.0.0.1';

      console.log('=== CREATE VNPAY PAYMENT ===');
      console.log('orderId:', orderId);
      console.log('userId:', req.user?.userId);

      if (!orderId) {
        return res.status(400).json({
          success: false,
          message: 'Order ID is required'
        });
      }

      const order = await Order.findById(orderId);

      if (!order) {
        return res.status(404).json({
          success: false,
          message: 'Order not found'
        });
      }

      const userId = req.user?.userId || req.userId;
      if (!userId || order.userId.toString() !== userId) {
        return res.status(403).json({
          success: false,
          message: 'Unauthorized'
        });
      }

      const orderInfo = `Thanh toan don hang ${order.orderNumber}`;
      const paymentData = VNPayService.createPaymentUrl(
        orderId,
        order.total,
        orderInfo,
        ipAddr,
        locale
      );

      order.vnpayOrderId = paymentData.vnpayOrderId;
      await order.save();

      console.log('Payment URL created successfully');

      res.json({
        success: true,
        data: {
          paymentUrl: paymentData.paymentUrl
        }
      });
    } catch (error: any) {
      console.error('Create VNPay payment error:', error);
      res.status(500).json({
        success: false,
        message: error.message || 'Internal server error'
      });
    }
  }

  // Callback từ VNPay
  async vnpayReturn(req: Request, res: Response) {
    try {
      const vnp_Params = req.query;

      console.log('=== VNPAY RETURN ===');
      console.log('Params:', vnp_Params);

      const verifyResult = VNPayService.verifyReturnUrl(vnp_Params);

      if (!verifyResult.isValid) {
        const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:3000';
        return res.redirect(`${frontendUrl}/payment/failed?message=Invalid signature`);
      }

      const order = await Order.findOne({ vnpayOrderId: verifyResult.txnRef });

      if (!order) {
        const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:3000';
        return res.redirect(`${frontendUrl}/payment/failed?message=Order not found`);
      }

      if (verifyResult.responseCode === '00') {
        // Thanh toán thành công
        order.status = 'completed';
        order.paymentStatus = 'paid';
        order.paymentDate = new Date();
        
        if (verifyResult.transactionNo) {
          order.transactionId = verifyResult.transactionNo;
        }
        
        await order.save();

        // ✅ CẬP NHẬT THỐNG KÊ AUDIOBOOK (không chặn luồng chính)
        this.updateAudiobookStats(order._id.toString()).catch(err => 
          console.error('Stats update failed but payment succeeded:', err)
        );

        // Grant access rights
        for (const item of order.items) {
          const existingAccess = await AccessRight.findOne({
            userId: order.userId,
            audiobookId: item.audiobookId
          });

          if (!existingAccess) {
            await AccessRight.create({
              userId: order.userId,
              audiobookId: item.audiobookId,
              grantedAt: new Date()
            });
          }
        }

        // Clear cart
        const cart = await Cart.findOne({ userId: order.userId });
        if (cart) {
          await CartItem.deleteMany({ cartId: cart._id });
        }

        console.log('Payment successful');

        const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:3000';
        return res.redirect(`${frontendUrl}/payment/success?orderId=${order._id}`);
      } else {
        order.status = 'cancelled';
        order.paymentStatus = 'failed';
        await order.save();

        console.log('Payment failed');

        const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:3000';
        return res.redirect(`${frontendUrl}/payment/failed?message=Payment failed`);
      }
    } catch (error: any) {
      console.error('VNPay return error:', error);
      const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:3000';
      return res.redirect(`${frontendUrl}/payment/failed?message=System error`);
    }
  }

  // IPN từ VNPay
  async vnpayIPN(req: Request, res: Response) {
    try {
      const vnp_Params = req.query;
      console.log('=== VNPAY IPN ===');

      const verifyResult = VNPayService.verifyReturnUrl(vnp_Params);

      if (!verifyResult.isValid) {
        return res.json({ RspCode: '97', Message: 'Invalid Signature' });
      }

      const order = await Order.findOne({ vnpayOrderId: verifyResult.txnRef });

      if (!order) {
        return res.json({ RspCode: '01', Message: 'Order not found' });
      }

      if (order.status === 'completed') {
        return res.json({ RspCode: '02', Message: 'Order already confirmed' });
      }

      if (verifyResult.responseCode === '00') {
        order.status = 'completed';
        order.paymentStatus = 'paid';
        order.paymentDate = new Date();
        
        if (verifyResult.transactionNo) {
          order.transactionId = verifyResult.transactionNo;
        }
        
        await order.save();

        // ✅ CẬP NHẬT THỐNG KÊ AUDIOBOOK (không chặn luồng chính)
        this.updateAudiobookStats(order._id.toString()).catch(err => 
          console.error('Stats update failed but payment succeeded:', err)
        );

        // Grant access
        for (const item of order.items) {
          const existingAccess = await AccessRight.findOne({
            userId: order.userId,
            audiobookId: item.audiobookId
          });

          if (!existingAccess) {
            await AccessRight.create({
              userId: order.userId,
              audiobookId: item.audiobookId,
              grantedAt: new Date()
            });
          }
        }

        return res.json({ RspCode: '00', Message: 'Success' });
      } else {
        order.status = 'cancelled';
        order.paymentStatus = 'failed';
        await order.save();

        return res.json({ RspCode: '00', Message: 'Confirm payment failed' });
      }
    } catch (error) {
      console.error('VNPay IPN error:', error);
      return res.json({ RspCode: '99', Message: 'Unknown error' });
    }
  }

  // Tạo QR Payment với VietQR URL
  async createVietcombankQR(req: AuthRequest, res: Response) {
    try {
      const { orderId } = req.body;

      console.log('=== CREATE VIETCOMBANK QR ===');
      console.log('orderId:', orderId);

      if (!orderId) {
        return res.status(400).json({
          success: false,
          message: 'Order ID is required'
        });
      }

      const order = await Order.findById(orderId);

      if (!order) {
        return res.status(404).json({
          success: false,
          message: 'Order not found'
        });
      }

      const userId = req.user?.userId || req.userId;
      if (!userId || order.userId.toString() !== userId) {
        return res.status(403).json({
          success: false,
          message: 'Unauthorized'
        });
      }

      const bankId = process.env.VIETCOMBANK_BANK_ID || 'VCB'; 
      const accountNo = process.env.VIETCOMBANK_ACCOUNT_NO || '1045283954';
      const accountName = process.env.VIETCOMBANK_ACCOUNT_NAME || 'LE MANH TUAN PHAN';
      
      const encodedAccountName = encodeURIComponent(accountName);
      const amount = Math.round(order.total);
      const description = encodeURIComponent(order.orderNumber);

      const qrCodeUrl = `https://img.vietqr.io/image/${bankId}-${accountNo}-compact.png?amount=${amount}&addInfo=${description}&accountName=${encodedAccountName}`;

      console.log('QR Code URL:', qrCodeUrl);

      order.vnpayOrderId = `VCB_${order.orderNumber}_${Date.now()}`;
      await order.save();

      console.log('Vietcombank QR Payment created successfully');

      res.json({
        success: true,
        data: {
          qrCode: qrCodeUrl,
          orderId: order._id,
          orderNumber: order.orderNumber,
          total: order.total,
          bankInfo: {
            accountNo: accountNo,
            accountName: accountName,
            bankName: 'Vietcombank',
            description: order.orderNumber
          }
        }
      });
    } catch (error: any) {
      console.error('Create Vietcombank QR error:', error);
      res.status(500).json({
        success: false,
        message: error.message || 'Internal server error'
      });
    }
  }

  // Check order status
  async checkOrderStatus(req: AuthRequest, res: Response) {
    try {
      const { orderId } = req.params;
      const userId = req.user?.userId || req.userId;

      console.log('=== CHECK ORDER STATUS ===');
      console.log('orderId:', orderId);
      console.log('userId:', userId);

      if (!userId) {
        return res.status(401).json({
          success: false,
          message: 'Unauthorized'
        });
      }

      const order = await Order.findOne({ _id: orderId, userId });

      if (!order) {
        return res.status(404).json({
          success: false,
          message: 'Order not found'
        });
      }

      console.log('Order status:', order.status);

      res.json({
        success: true,
        data: {
          status: order.status,
          paymentStatus: order.paymentStatus,
          orderId: order._id
        }
      });
    } catch (error: any) {
      console.error('Check order status error:', error);
      res.status(500).json({
        success: false,
        message: error.message || 'Internal server error'
      });
    }
  }

  // Test complete payment
  async testCompletePayment(req: AuthRequest, res: Response) {
    try {
      const { orderId } = req.body;
      const userId = req.user?.userId || req.userId;

      console.log('=== TEST COMPLETE PAYMENT ===');
      console.log('orderId:', orderId);
      console.log('userId:', userId);

      if (!orderId) {
        return res.status(400).json({
          success: false,
          message: 'Order ID is required'
        });
      }

      if (!userId) {
        return res.status(401).json({
          success: false,
          message: 'Unauthorized'
        });
      }

      const order = await Order.findById(orderId);

      if (!order) {
        return res.status(404).json({
          success: false,
          message: 'Order not found'
        });
      }

      if (order.userId.toString() !== userId) {
        return res.status(403).json({
          success: false,
          message: 'Unauthorized'
        });
      }

      if (order.status === 'completed') {
        return res.json({
          success: true,
          message: 'Order already completed',
          orderId: order._id
        });
      }

      // Update order
      order.status = 'completed';
      order.paymentStatus = 'paid';
      order.paymentDate = new Date();
      order.transactionId = 'TEST-' + Date.now();
      await order.save();

      console.log('✅ Order status updated to completed');

      // ✅ CẬP NHẬT THỐNG KÊ AUDIOBOOK
      try {
        await this.updateAudiobookStats(order._id.toString());
      } catch (statsError) {
        console.error('⚠️ Stats update failed but continuing:', statsError);
        // Không throw error, vẫn tiếp tục
      }

      // Grant access rights
      console.log('✅ Granting access rights...');
      for (const item of order.items) {
        try {
          const existingAccess = await AccessRight.findOne({
            userId: order.userId,
            audiobookId: item.audiobookId
          });

          if (!existingAccess) {
            await AccessRight.create({
              userId: order.userId,
              audiobookId: item.audiobookId,
              grantedAt: new Date()
            });
            console.log(`✅ Access granted for audiobook: ${item.audiobookId}`);
          } else {
            console.log(`ℹ️ Access already exists for audiobook: ${item.audiobookId}`);
          }
        } catch (accessError) {
          console.error(`❌ Error granting access for ${item.audiobookId}:`, accessError);
        }
      }

      // Clear cart
      console.log('✅ Clearing cart...');
      try {
        const cart = await Cart.findOne({ userId: order.userId });
        if (cart) {
          await CartItem.deleteMany({ cartId: cart._id });
          console.log('✅ Cart cleared');
        }
      } catch (cartError) {
        console.error('⚠️ Error clearing cart:', cartError);
      }

      console.log('✅ Test payment completed successfully');

      res.json({
        success: true,
        message: 'Payment completed successfully',
        orderId: order._id,
        orderNumber: order.orderNumber
      });
    } catch (error: any) {
      console.error('❌ Test complete payment error:', error);
      console.error('Error stack:', error.stack);
      res.status(500).json({
        success: false,
        message: error.message || 'Internal server error',
        error: process.env.NODE_ENV === 'development' ? error.stack : undefined
      });
    }
  }
}

export default new PaymentController();
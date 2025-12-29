import { Request, Response } from 'express';
import Order from '../../models/commerce/Order';
import Cart from '../../models/commerce/Cart';
import CartItem from '../../models/commerce/CartItem';
import Coupon from '../../models/commerce/Coupon';
import Audiobook from '../../models/content/Audiobook';
import AccessRight from '../../models/content/AccessRight'; // ✅ IMPORT
import fs from 'fs';
import path from 'path';

interface AuthRequest extends Request {
  userId?: string;
  user?: {
    userId: string;
    role: string;
  };
}

class OrderController {
  // ✅ FIX: Hàm hỗ trợ stream audio với type checking
  private streamAudioFile(
    filePath: string,
    fileSize: number,
    range: string | undefined,
    res: Response
  ): void {
    if (range) {
      const parts = range.replace(/bytes=/, '').split('-');
      const start = parseInt(parts[0], 10);
      const end = parts[1] ? parseInt(parts[1], 10) : fileSize - 1;

      if (
        isNaN(start) ||
        isNaN(end) ||
        start >= fileSize ||
        end >= fileSize ||
        start > end
      ) {
        res.setHeader('Content-Range', `bytes */${fileSize}`);
        res.status(416).end();
        return;
      }

      const chunkSize = end - start + 1;
      const fileStream = fs.createReadStream(filePath, { start, end });

      res.writeHead(206, {
        'Content-Range': `bytes ${start}-${end}/${fileSize}`,
        'Accept-Ranges': 'bytes',
        'Content-Length': chunkSize,
        'Content-Type': 'audio/mpeg',
      });

      fileStream.pipe(res);
    } else {
      res.writeHead(200, {
        'Content-Length': fileSize,
        'Content-Type': 'audio/mpeg',
        'Accept-Ranges': 'bytes',
      });
      fs.createReadStream(filePath).pipe(res);
    }
  }

  // ✅ SỬA: Thêm audiobook miễn phí vào thư viện (TẠO AccessRight)
  async addFreeAudiobook(req: AuthRequest, res: Response) {
    try {
      const userId = req.user?.userId || req.userId;
      const { audiobookId } = req.body;

      console.log('📚 Add free audiobook request:', { userId, audiobookId });

      if (!userId) {
        return res.status(401).json({ success: false, message: 'Unauthorized' });
      }

      if (!audiobookId) {
        return res.status(400).json({ success: false, message: 'audiobookId là bắt buộc' });
      }

      // ✅ BƯỚC 1: Kiểm tra audiobook tồn tại và miễn phí
      const audiobook = await Audiobook.findById(audiobookId);
      if (!audiobook) {
        return res.status(404).json({ success: false, message: 'Audiobook không tồn tại' });
      }

      if (!audiobook.isFree) {
        return res.status(400).json({ success: false, message: 'Audiobook này không miễn phí' });
      }

      // ✅ BƯỚC 2: Kiểm tra đã có AccessRight chưa
      const existingAccess = await AccessRight.findOne({
        userId,
        audiobookId,
      });

      if (existingAccess) {
        console.log('⚠️ User already has access:', existingAccess._id);
        return res.status(400).json({ 
          success: false, 
          message: 'Bạn đã có audiobook này trong thư viện' 
        });
      }

      // ✅ BƯỚC 3: Tạo AccessRight (QUAN TRỌNG!)
      const accessRight = await AccessRight.create({
        userId,
        audiobookId,
        grantedAt: new Date(),
        progress: 0,
        lastPlayed: null
      });

      console.log('✅ AccessRight created:', accessRight._id);

      // ✅ BƯỚC 4: Tạo Order miễn phí (để tracking)
      const orderNumber = `FREE-${Date.now()}-${Math.random()
        .toString(36)
        .substr(2, 9)
        .toUpperCase()}`;

      const order = await Order.create({
        userId,
        orderNumber,
        items: [
          {
            audiobookId,
            title: audiobook.title,
            price: 0,
            quantity: 1,
          },
        ],
        subtotal: 0,
        discount: 0,
        tax: 0,
        total: 0,
        status: 'completed',
        paymentStatus: 'completed',
        paymentMethod: 'free',
        paymentDate: new Date(),
        orderDate: new Date(),
      });

      console.log('✅ Free order created:', order.orderNumber);

      return res.status(201).json({
        success: true,
        message: 'Đã thêm vào thư viện',
        data: { 
          order,
          accessRight 
        },
      });
    } catch (error: any) {
      console.error('❌ Add free audiobook error:', error);
      
      // Check duplicate key error
      if (error.code === 11000) {
        return res.status(400).json({ 
          success: false, 
          message: 'Bạn đã có audiobook này trong thư viện' 
        });
      }
      
      return res.status(500).json({ 
        success: false, 
        message: error.message || 'Lỗi khi thêm vào thư viện' 
      });
    }
  }

  // Tạo đơn hàng từ giỏ hàng
  async createOrder(req: AuthRequest, res: Response) {
    try {
      const userId = req.user?.userId || req.userId;
      const { couponCode } = req.body;

      if (!userId) {
        return res.status(401).json({ success: false, message: 'Unauthorized' });
      }

      const cart = await Cart.findOne({ userId }).lean();
      if (!cart) {
        return res.status(400).json({ success: false, message: 'Giỏ hàng không tồn tại' });
      }

      const cartItems = await CartItem.find({ cartId: cart._id })
        .populate<{ audiobookId: any }>('audiobookId')
        .lean();

      if (cartItems.length === 0) {
        return res
          .status(400)
          .json({ success: false, message: 'Giỏ hàng trống - Vui lòng thêm sản phẩm vào giỏ hàng' });
      }

      let subtotal = 0;
      const orderItems: any[] = [];

      for (const item of cartItems) {
        const audiobook = item.audiobookId;
        if (!audiobook) continue;

        const price = audiobook.isFree ? 0 : audiobook.price;
        const itemTotal = price * item.quantity;
        subtotal += itemTotal;

        orderItems.push({
          audiobookId: audiobook._id,
          title: audiobook.title,
          price,
          quantity: item.quantity,
        });
      }

      if (orderItems.length === 0) {
        return res
          .status(400)
          .json({ success: false, message: 'Không có sản phẩm hợp lệ trong giỏ hàng' });
      }

      // Áp dụng mã giảm giá
      let discount = 0;
      if (couponCode) {
        const coupon = await Coupon.findOne({
          code: couponCode.toUpperCase(),
          isActive: true,
          validTo: { $gte: new Date() },
        });

        if (
          coupon &&
          coupon.usedCount < coupon.usageLimit &&
          subtotal >= coupon.minOrderValue
        ) {
          if (coupon.discountType === 'percentage') {
            discount = (subtotal * coupon.discountValue) / 100;
            if (coupon.maxDiscount) discount = Math.min(discount, coupon.maxDiscount);
          } else {
            discount = coupon.discountValue;
          }

          coupon.usedCount += 1;
          await coupon.save();
        }
      }

      const tax = Math.round((subtotal - discount) * 0.1);
      const total = subtotal - discount + tax;

      const orderNumber = `ORD-${Date.now()}-${Math.random()
        .toString(36)
        .substr(2, 9)
        .toUpperCase()}`;

      const order = await Order.create({
        userId,
        orderNumber,
        items: orderItems,
        subtotal,
        discount,
        tax,
        total,
        status: 'pending',
        paymentStatus: 'unpaid',
        couponCode: couponCode || null,
      });

      return res.status(201).json({
        success: true,
        message: 'Đơn hàng đã được tạo thành công',
        data: { order },
      });
    } catch (error: any) {
      console.error('Create order error:', error);
      return res.status(500).json({
        success: false,
        message: error.message || 'Lỗi khi tạo đơn hàng',
      });
    }
  }

  // Lấy danh sách đơn hàng của user
  async getUserOrders(req: AuthRequest, res: Response) {
    try {
      const userId = req.user?.userId || req.userId;
      const { status, page = 1, limit = 10 } = req.query as any;

      if (!userId) {
        return res.status(401).json({ success: false, message: 'Unauthorized' });
      }

      const query: any = { userId };
      if (status) query.status = status;

      const orders = await Order.find(query)
        .sort({ createdAt: -1 })
        .skip((Number(page) - 1) * Number(limit))
        .limit(Number(limit));

      const total = await Order.countDocuments(query);

      return res.json({
        success: true,
        data: orders,
        pagination: {
          total,
          page: Number(page),
          limit: Number(limit),
          pages: Math.ceil(total / Number(limit)),
        },
      });
    } catch (error: any) {
      console.error('Get orders error:', error);
      return res.status(500).json({ success: false, message: error.message });
    }
  }

  // Lấy chi tiết đơn hàng
  async getOrderById(req: AuthRequest, res: Response) {
    try {
      const { id } = req.params;
      const userId = req.user?.userId || req.userId;

      if (!userId) {
        return res.status(401).json({ success: false, message: 'Unauthorized' });
      }

      const order = await Order.findOne({ _id: id, userId });
      if (!order) {
        return res.status(404).json({ success: false, message: 'Không tìm thấy đơn hàng' });
      }

      return res.json({ success: true, data: order });
    } catch (error: any) {
      console.error('Get order error:', error);
      return res.status(500).json({ success: false, message: error.message });
    }
  }

  // Hủy đơn hàng
  async cancelOrder(req: AuthRequest, res: Response) {
    try {
      const { id } = req.params;
      const userId = req.user?.userId || req.userId;

      if (!userId) {
        return res.status(401).json({ success: false, message: 'Unauthorized' });
      }

      const order = await Order.findOne({ _id: id, userId });
      if (!order) {
        return res.status(404).json({ success: false, message: 'Không tìm thấy đơn hàng' });
      }

      if (order.status !== 'pending') {
        return res.status(400).json({ success: false, message: 'Không thể hủy đơn hàng này' });
      }

      order.status = 'cancelled';
      await order.save();

      return res.json({ success: true, message: 'Đã hủy đơn hàng', data: order });
    } catch (error: any) {
      console.error('Cancel order error:', error);
      return res.status(500).json({ success: false, message: error.message });
    }
  }

  // Stream demo audio (không cần đăng nhập)
  async streamDemo(req: Request, res: Response) {
    try {
      const { id } = req.params;

      const audiobook = await Audiobook.findById(id);
      if (!audiobook || !audiobook.demoAudioUrl) {
        return res.status(404).json({ success: false, message: 'Demo audio không tồn tại' });
      }

      const filePath = path.join(__dirname, '../../uploads/audio', audiobook.demoAudioUrl);
      if (!fs.existsSync(filePath)) {
        return res
          .status(404)
          .json({ success: false, message: 'File demo không tồn tại trên server' });
      }

      const stat = fs.statSync(filePath);
      const fileSize = stat.size;
      const range = req.headers.range;

      this.streamAudioFile(filePath, fileSize, range, res);
    } catch (error: any) {
      console.error('Stream demo error:', error);
      res.status(500).json({ success: false, message: 'Lỗi khi phát demo' });
    }
  }

  // Stream full audio (cần quyền sở hữu)
  async streamFull(req: AuthRequest, res: Response) {
    try {
      const { id } = req.params;
      const userId = req.user?.userId || req.userId;

      if (!userId) {
        return res.status(401).json({ success: false, message: 'Unauthorized' });
      }

      const audiobook = await Audiobook.findById(id);
      if (!audiobook || !audiobook.fullAudioUrl) {
        return res.status(404).json({ success: false, message: 'Audio không tồn tại' });
      }

      const hasAccess =
        audiobook.isFree ||
        (await Order.findOne({
          userId,
          'items.audiobookId': id,
          status: 'completed',
        }));

      if (!hasAccess) {
        return res
          .status(403)
          .json({ success: false, message: 'Bạn chưa mua audiobook này' });
      }

      const filePath = path.join(__dirname, '../../uploads/audio', audiobook.fullAudioUrl);
      if (!fs.existsSync(filePath)) {
        return res
          .status(404)
          .json({ success: false, message: 'File audio không tồn tại trên server' });
      }

      const stat = fs.statSync(filePath);
      const fileSize = stat.size;
      const range = req.headers.range;

      this.streamAudioFile(filePath, fileSize, range, res);
    } catch (error: any) {
      console.error('Stream full error:', error);
      res.status(500).json({ success: false, message: 'Lỗi khi phát audio' });
    }
  }
}

export default new OrderController();
import Order from '../../models/commerce/Order';
import OrderDetail from '../../models/commerce/OrderDetail';
import Cart from '../../models/commerce/Cart';
import CartItem from '../../models/commerce/CartItem';
import AccessRight from '../../models/content/AccessRight';
import * as couponService from '../commerce/couponService';
import crypto from 'crypto';
import ConversionFunnel from '../../models/analytics/ConversionFunnel';

const TAX_RATE = 0.1;

const generateOrderNumber = () => {
  const timestamp = Date.now().toString(36).toUpperCase();
  const random = crypto.randomBytes(4).toString('hex').toUpperCase();
  return `ORD-${timestamp}-${random}`;
};

export const createOrder = async (
  userId: string,
  couponCode?: string,
  sessionCode?: string,
  idempotencyKey?: string
) => {
  if (idempotencyKey) {
    const existingOrder = await Order.findOne({ idempotencyKey, userId });
    if (existingOrder) {
      const details = await OrderDetail.find({ orderId: existingOrder._id }).populate('audiobookId');
      return {
        order: existingOrder,
        details,
        message: 'Order already exists'
      };
    }
  }

  const cart = await Cart.findOne({ userId });
  if (!cart) {
    throw new Error('Cart not found');
  }

  const cartItems = await CartItem.find({ cartId: cart._id })
    .populate('audiobookId')
    .lean();

  if (cartItems.length === 0) {
    throw new Error('Cart is empty');
  }
  let totalAmount = 0;
  cartItems.forEach((item: any) => {
    totalAmount += item.audiobookId.price * item.quantity;
  });


  let subtotal = 0;
  const orderItems: any[] = [];

  for (const item of cartItems) {
    const audiobook = item.audiobookId as any;

    if (!audiobook || !audiobook._id) {
      console.error('Invalid audiobook in cart item:', item);
      continue;
    }

    if (audiobook.isFree) {
      continue;
    }

    const hasAccess = await AccessRight.findOne({
      userId,
      audiobookId: audiobook._id
    });

    if (hasAccess) {
      continue;
    }

    const itemTotal = audiobook.price * item.quantity;
    subtotal += itemTotal;

    orderItems.push({
      audiobookId: audiobook._id,
      quantity: item.quantity,
      price: audiobook.price,
      title: audiobook.title
    });
  }

  if (orderItems.length === 0) {
    throw new Error('No valid items in cart');
  }

  let discount = 0;
  let couponId = undefined;

  if (couponCode) {
    const couponResult = await couponService.applyCoupon(couponCode, userId, subtotal);
    discount = couponResult.discount;
    couponId = couponResult.couponId;
  }

  const tax = Math.round((subtotal - discount) * TAX_RATE);
  const total = subtotal - discount + tax;

  const orderNumber = generateOrderNumber();

  const order = await Order.create({
    userId,
    orderNumber,
    couponId,
    subtotal,
    discount,
    tax,
    total,
    status: 'pending',
    paymentStatus: 'pending',
    idempotencyKey,
    metadata: {
      itemCount: orderItems.length,
      appliedCoupon: couponCode || null
    },
    orderDate: new Date()
  });

  for (const item of cartItems) {
    await OrderDetail.create({
      orderId: order._id,
      audiobookId: (item as any).audiobookId._id,
      quantity: item.quantity,
      price: (item as any).audiobookId.price
    });

    if (sessionCode) {
      await ConversionFunnel.create({
        userId,
        sessionCode,
        audiobookId: (item as any).audiobookId._id,
        step: 'checkout'
      }).catch(err => console.error('Conversion tracking error:', err));
    }
  }

  const populatedDetails = await OrderDetail.find({
    orderId: order._id
  }).populate('audiobookId');

  return {
    order,
    details: populatedDetails,
    message: 'Order created successfully'
  };
};

export const getOrdersByUser = async (userId: string) => {
  const orders = await Order.find({ userId })
    .populate('couponId')
    .sort({ createdAt: -1 });

  const ordersWithDetails = await Promise.all(
    orders.map(async (order) => {
      const details = await OrderDetail.find({ orderId: order._id }).populate('audiobookId');
      return {
        ...order.toObject(),
        details
      };
    })
  );

  return ordersWithDetails;
};

export const getOrderById = async (orderId: string, userId: string) => {
  const order = await Order.findOne({ _id: orderId, userId }).populate('couponId');

  if (!order) {
    throw new Error('Order not found');
  }

  const details = await OrderDetail.find({ orderId: order._id }).populate('audiobookId');
  
  return {
    ...order.toObject(),
    details
  };
};

export const completeOrder = async (orderId: string, userId: string, sessionCode?: string) => {
  const order = await Order.findOne({ _id: orderId, userId });

  if (!order) {
    throw new Error('Order not found');
  }

  if (order.status !== 'pending') {
    throw new Error('Order already processed');
  }

  order.status = 'completed';
  order.paymentStatus = 'paid';
  await order.save();

  const orderDetails = await OrderDetail.find({ orderId: order._id });
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  for (const detail of orderDetails) {
    const existingAccess = await AccessRight.findOne({
      userId,
      audiobookId: detail.audiobookId
    });

    if (!existingAccess) {
      await AccessRight.create({
        userId,
        audiobookId: detail.audiobookId,
        grantedAt: new Date()
      });
    }
  }

  if (order.couponId) {
    await couponService.incrementCouponUsage(order.couponId.toString(), userId);
  }

  const cart = await Cart.findOne({ userId });
  if (cart) {
    await CartItem.deleteMany({ cartId: cart._id });
  }

  return order;
};

export const cancelOrder = async (orderId: string, userId: string) => {
  const order = await Order.findOne({ _id: orderId, userId });

  if (!order) {
    throw new Error('Order not found');
  }

  if (order.status !== 'pending') {
    throw new Error('Cannot cancel order');
  }

  order.status = 'cancelled';
  await order.save();

  return order;
};
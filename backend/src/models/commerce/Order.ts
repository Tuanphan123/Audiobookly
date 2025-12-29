import mongoose, { Schema, Document } from 'mongoose';

export interface IOrderItem {
  audiobookId: mongoose.Types.ObjectId;
  title: string;
  price: number;
  quantity: number;
}

export interface IOrder extends Document {
  userId: mongoose.Types.ObjectId;
  orderNumber: string;
  items: IOrderItem[];
  couponId?: mongoose.Types.ObjectId;
  couponCode?: string;
  subtotal: number;
  discount: number;
  tax: number;
  total: number;
  status: 'pending' | 'processing' | 'completed' | 'cancelled' | 'failed';
  paymentStatus: 'unpaid' | 'pending' | 'paid' | 'failed' | 'refunded' | 'completed';
  paymentMethod?: string;
  paymentDate?: Date;
  transactionId?: string;
  vnpayOrderId?: string;
  idempotencyKey?: string;
  metadata?: any;
  orderDate: Date;
  createdAt: Date;
  updatedAt: Date;
}

const OrderItemSchema = new Schema({
  audiobookId: { 
    type: Schema.Types.ObjectId, 
    ref: 'Audiobook', 
    required: true 
  },
  title: { 
    type: String, 
    required: true 
  },
  price: { 
    type: Number, 
    required: true, 
    min: 0 
  },
  quantity: { 
    type: Number, 
    required: true, 
    min: 1,
    default: 1
  }
}, { _id: false });

const OrderSchema = new Schema<IOrder>({
  userId: { 
    type: Schema.Types.ObjectId, 
    ref: 'User', 
    required: true 
  },
  orderNumber: { 
    type: String, 
    required: true, 
    unique: true 
  },
  items: {
    type: [OrderItemSchema],
    required: true,
    validate: {
      validator: function(items: IOrderItem[]) {
        return items && items.length > 0;
      },
      message: 'Order must have at least one item'
    }
  },
  couponId: { 
    type: Schema.Types.ObjectId, 
    ref: 'Coupon' 
  },
  couponCode: {
    type: String,
    uppercase: true
  },
  subtotal: { 
    type: Number, 
    required: true, 
    min: 0,
    default: 0
  },
  discount: { 
    type: Number, 
    default: 0, 
    min: 0 
  },
  tax: { 
    type: Number, 
    default: 0, 
    min: 0 
  },
  total: { 
    type: Number, 
    required: true, 
    min: 0,
    default: 0
  },
  status: {
    type: String,
    enum: ['pending', 'processing', 'completed', 'cancelled', 'failed'],
    default: 'pending'
  },
  paymentStatus: {
    type: String,
    enum: ['unpaid', 'pending', 'paid', 'failed', 'refunded', 'completed'],
    default: 'unpaid'
  },
  paymentMethod: {
    type: String,
    maxlength: 50
  },
  paymentDate: {
    type: Date
  },
  transactionId: {
    type: String
  },
  vnpayOrderId: {
    type: String
  },
  idempotencyKey: { 
    type: String, 
    unique: true, 
    sparse: true 
  },
  metadata: { 
    type: Schema.Types.Mixed 
  },
  orderDate: { 
    type: Date, 
    default: Date.now 
  }
}, { 
  timestamps: true 
});

// Indexes
OrderSchema.index({ userId: 1, createdAt: -1 });
OrderSchema.index({ orderNumber: 1 });
OrderSchema.index({ status: 1 });
OrderSchema.index({ paymentStatus: 1 });
OrderSchema.index({ idempotencyKey: 1 });
OrderSchema.index({ vnpayOrderId: 1 });

export default mongoose.model<IOrder>('Order', OrderSchema);
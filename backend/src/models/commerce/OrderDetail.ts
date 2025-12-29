import mongoose, { Schema, Document } from 'mongoose';

export interface IOrderDetail extends Document {
  orderId: mongoose.Types.ObjectId;
  audiobookId: mongoose.Types.ObjectId;
  quantity: number;
  price: number;
}

const OrderDetailSchema = new Schema<IOrderDetail>({
  orderId: { type: Schema.Types.ObjectId, ref: 'Order', required: true },
  audiobookId: { type: Schema.Types.ObjectId, ref: 'Audiobook', required: true },
  quantity: { type: Number, required: true },
  price: { type: Number, required: true }
});

export default mongoose.model<IOrderDetail>('OrderDetail', OrderDetailSchema);
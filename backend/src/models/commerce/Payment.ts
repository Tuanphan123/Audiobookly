import mongoose, { Schema, Document } from 'mongoose';

export interface IPayment extends Document {
  orderId: mongoose.Types.ObjectId;
  method: string;
  amount: number;
  status: string;
  paymentDate: Date;
}

const PaymentSchema = new Schema<IPayment>({
  orderId: { type: Schema.Types.ObjectId, ref: 'Order', required: true },
  method: { type: String, required: true, maxlength: 50 },
  amount: { type: Number, required: true },
  status: { type: String, required: true, maxlength: 50 },
  paymentDate: { type: Date, default: Date.now }
});

export default mongoose.model<IPayment>('Payment', PaymentSchema);
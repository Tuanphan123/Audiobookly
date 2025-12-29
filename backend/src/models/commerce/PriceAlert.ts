import mongoose, { Schema, Document } from 'mongoose';

export interface IPriceAlert extends Document {
  userId: mongoose.Types.ObjectId;
  audiobookId: mongoose.Types.ObjectId;
  originalPrice: number;
  currentPrice: number;
  discountPercentage: number;
  notified: boolean;
  createdAt: Date;
}

const PriceAlertSchema = new Schema<IPriceAlert>({
  userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  audiobookId: { type: Schema.Types.ObjectId, ref: 'Audiobook', required: true },
  originalPrice: { type: Number, required: true },
  currentPrice: { type: Number, required: true },
  discountPercentage: { type: Number, required: true },
  notified: { type: Boolean, default: false },
  createdAt: { type: Date, default: Date.now, expires: '30d' }
});

PriceAlertSchema.index({ userId: 1, notified: 1 });
PriceAlertSchema.index({ audiobookId: 1 });

export default mongoose.model<IPriceAlert>('PriceAlert', PriceAlertSchema);
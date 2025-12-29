import mongoose, { Schema, Document } from 'mongoose';

export interface ICartItem extends Document {
  cartId: mongoose.Types.ObjectId;
  audiobookId: mongoose.Types.ObjectId;
  quantity: number;
  createdAt: Date;
  updatedAt: Date;
}

const CartItemSchema = new Schema<ICartItem>({
  cartId: { type: Schema.Types.ObjectId, ref: 'Cart', required: true },
  audiobookId: { type: Schema.Types.ObjectId, ref: 'Audiobook', required: true },
  quantity: { type: Number, required: true, default: 1, min: 1, max: 10 }
}, { timestamps: true });

CartItemSchema.index({ cartId: 1, audiobookId: 1 }, { unique: true });

export default mongoose.model<ICartItem>('CartItem', CartItemSchema);
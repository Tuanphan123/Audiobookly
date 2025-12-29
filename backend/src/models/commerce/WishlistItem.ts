import mongoose, { Schema, Document } from 'mongoose';

export interface IWishlistItem extends Document {
  wishlistId: mongoose.Types.ObjectId;
  audiobookId: mongoose.Types.ObjectId;
  addedAt: Date;
  notifyOnDiscount: boolean;
  originalPrice: number;
}

const WishlistItemSchema = new Schema<IWishlistItem>({
  wishlistId: { type: Schema.Types.ObjectId, ref: 'Wishlist', required: true },
  audiobookId: { type: Schema.Types.ObjectId, ref: 'Audiobook', required: true },
  addedAt: { type: Date, default: Date.now },
  notifyOnDiscount: { type: Boolean, default: true },
  originalPrice: { type: Number, required: true }
});

WishlistItemSchema.index({ wishlistId: 1, audiobookId: 1 }, { unique: true });
WishlistItemSchema.index({ audiobookId: 1 });

export default mongoose.model<IWishlistItem>('WishlistItem', WishlistItemSchema);
import mongoose, { Schema, Document } from 'mongoose';

export interface IWishlist extends Document {
  userId: mongoose.Types.ObjectId;
  shareToken?: string;
  isPublic: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const WishlistSchema = new Schema<IWishlist>({
  userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
  shareToken: { type: String, unique: true, sparse: true },
  isPublic: { type: Boolean, default: false }
}, { timestamps: true });

WishlistSchema.index({ userId: 1 });
WishlistSchema.index({ shareToken: 1 });

export default mongoose.model<IWishlist>('Wishlist', WishlistSchema);
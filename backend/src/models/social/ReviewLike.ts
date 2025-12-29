import mongoose, { Schema, Document } from 'mongoose';

export interface IReviewLike extends Document {
  userId: mongoose.Types.ObjectId;
  reviewId: mongoose.Types.ObjectId;
  createdAt: Date;
}

const ReviewLikeSchema = new Schema<IReviewLike>({
  userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  reviewId: { type: Schema.Types.ObjectId, ref: 'Review', required: true },
  createdAt: { type: Date, default: Date.now }
});

ReviewLikeSchema.index({ userId: 1, reviewId: 1 }, { unique: true });
ReviewLikeSchema.index({ reviewId: 1 });

export default mongoose.model<IReviewLike>('ReviewLike', ReviewLikeSchema);
import mongoose, { Schema, Document } from 'mongoose';

export interface IReviewReply extends Document {
  userId: mongoose.Types.ObjectId;
  reviewId: mongoose.Types.ObjectId;
  comment: string;
  isEdited: boolean;
  likes: number;
  createdAt: Date;
  updatedAt: Date;
}

const ReviewReplySchema = new Schema<IReviewReply>({
  userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  reviewId: { type: Schema.Types.ObjectId, ref: 'Review', required: true },
  comment: { type: String, required: true, maxlength: 1000 },
  isEdited: { type: Boolean, default: false },
  likes: { type: Number, default: 0 }
}, { timestamps: true });

ReviewReplySchema.index({ reviewId: 1, createdAt: 1 });
ReviewReplySchema.index({ userId: 1 });

export default mongoose.model<IReviewReply>('ReviewReply', ReviewReplySchema);
import mongoose, { Schema, Document } from 'mongoose';

export interface IReviewReport extends Document {
  userId: mongoose.Types.ObjectId;
  reviewId: mongoose.Types.ObjectId;
  reason: string;
  description?: string;
  status: 'pending' | 'reviewed' | 'resolved' | 'rejected';
  createdAt: Date;
  updatedAt: Date;
}

const ReviewReportSchema = new Schema<IReviewReport>({
  userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  reviewId: { type: Schema.Types.ObjectId, ref: 'Review', required: true },
  reason: { 
    type: String, 
    required: true,
    enum: ['spam', 'inappropriate', 'offensive', 'fake', 'other']
  },
  description: { type: String, maxlength: 500 },
  status: {
    type: String,
    enum: ['pending', 'reviewed', 'resolved', 'rejected'],
    default: 'pending'
  }
}, { timestamps: true });

ReviewReportSchema.index({ reviewId: 1 });
ReviewReportSchema.index({ userId: 1 });
ReviewReportSchema.index({ status: 1 });

export default mongoose.model<IReviewReport>('ReviewReport', ReviewReportSchema);
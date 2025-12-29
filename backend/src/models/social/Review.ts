import mongoose, { Schema, Document } from 'mongoose';

export interface IReview extends Document {
  userId: mongoose.Types.ObjectId;
  audiobookId: mongoose.Types.ObjectId;
  orderId: mongoose.Types.ObjectId | null;
  rating: number;
  comment: string;
  images: string[];
  videos: string[];
  isEdited: boolean;
  isReported: boolean;
  reportCount: number;
  likes: number;
  createdAt: Date;
  updatedAt: Date;
}

const ReviewSchema = new Schema<IReview>({
  userId: {
    type: Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  audiobookId: {
    type: Schema.Types.ObjectId,
    ref: 'Audiobook',
    required: true
  },
  orderId: {
    type: Schema.Types.ObjectId,
    ref: 'Order',
    required: false,
    default: null
  },
  rating: {
    type: Number,
    required: true,
    min: 1,
    max: 5,
    validate: {
      validator: function (v: number) {
        return Number.isInteger(v) || (v % 0.5 === 0); // Cho phép 1, 1.5, 2, 2.5, ..., 5
      },
      message: 'Rating must be between 1 and 5 (integers or half-stars)'
    }
  },
  comment: {
    type: String,
    required: true,
    maxlength: 2000
  },
  images: [{ type: String }],
  videos: [{ type: String }],
  isEdited: {
    type: Boolean,
    default: false
  },
  isReported: {
    type: Boolean,
    default: false
  },
  reportCount: {
    type: Number,
    default: 0
  },
  likes: {
    type: Number,
    default: 0
  }
}, {
  timestamps: true
});

// Indexes
ReviewSchema.index({ userId: 1, audiobookId: 1 }, { unique: true });
ReviewSchema.index({ audiobookId: 1, createdAt: -1 });
ReviewSchema.index({ userId: 1 });
ReviewSchema.index({ rating: 1 });

export default mongoose.model<IReview>('Review', ReviewSchema);
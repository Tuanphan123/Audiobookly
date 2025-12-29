import mongoose, { Schema, Document } from 'mongoose';

export interface IChapter {
  title: string;
  audioUrl: string;
  duration: number; // in minutes
  order: number;
}

// ✅ THÊM CÁC FIELDS MỚI VÀO INTERFACE
export interface IAudiobook extends Document {
  title: string;
  description: string;
  price: number;
  genre: string;
  coverImage: string;
  isFree: boolean;
  isFeatured?: boolean;
  demoAudioUrl?: string;
  fullAudioUrl?: string; // Deprecated - use chapters instead
  chapters: IChapter[]; // Array of chapters
  author: string; // Tên tác giả (string)
  authorId?: mongoose.Types.ObjectId; // ✅ THÊM: ID của user tác giả
  narrator?: string;
  duration?: number; // Total duration calculated from chapters
  language: string;
  publishedDate?: Date;
  publisher?: string;
  isbn?: string;
  rating?: number;
  totalReviews?: number;
  totalListens?: number;
  revenue?: number; // ✅ THÊM FIELD NÀY - Tổng doanh thu từ audiobook
  uploadedBy?: mongoose.Types.ObjectId;
  status?: 'pending' | 'approved' | 'rejected';

  // ✅ THÊM CÁC FIELDS APPROVAL MỚI
  approvedBy?: mongoose.Types.ObjectId;
  approvedAt?: Date;
  rejectedBy?: mongoose.Types.ObjectId;
  rejectedAt?: Date;
  reviewNote?: string;
  rejectionReason?: string;

  createdAt: Date;
  updatedAt: Date;
}

const ChapterSchema = new Schema<IChapter>({
  title: { type: String, required: true, maxlength: 255 },
  audioUrl: { type: String, required: true, maxlength: 255 },
  duration: { type: Number, required: true },
  order: { type: Number, required: true }
}, { _id: true });

const AudiobookSchema = new Schema<IAudiobook>({
  title: { type: String, required: true, maxlength: 255 },
  description: { type: String, required: true },
  price: {
    type: Number,
    required: function (this: IAudiobook) {
      return !this.isFree;
    },
    default: 0
  },
  genre: { type: String, required: true, maxlength: 50 },
  coverImage: { type: String, required: true, maxlength: 255 },
  isFree: { type: Boolean, default: false },
  isFeatured: { type: Boolean, default: false },
  demoAudioUrl: { type: String, maxlength: 255 },
  fullAudioUrl: { type: String, maxlength: 255 },
  chapters: { type: [ChapterSchema], default: [] },
  author: { type: String, required: true, maxlength: 255 }, // Tên tác giả
  authorId: { type: Schema.Types.ObjectId, ref: 'User' }, // ✅ THÊM: Reference đến User
  narrator: { type: String, maxlength: 255 },
  duration: { type: Number },
  language: { type: String, required: true, default: 'Vietnamese', maxlength: 50 },
  publishedDate: { type: Date },
  publisher: { type: String, maxlength: 255 },
  isbn: { type: String, maxlength: 50 },
  rating: { type: Number, min: 0, max: 5, default: 0 },
  totalReviews: { type: Number, default: 0 },
  totalListens: { type: Number, default: 0 },
  revenue: { type: Number, default: 0, min: 0 }, // ✅ THÊM FIELD NÀY
  uploadedBy: { type: Schema.Types.ObjectId, ref: 'User' },
  status: {
    type: String,
    enum: ['pending', 'approved', 'rejected'],
    default: 'pending' // ✅ Default là pending
  },

  // ✅ CÁC FIELDS APPROVAL
  approvedBy: { type: Schema.Types.ObjectId, ref: 'User' },
  approvedAt: { type: Date },
  rejectedBy: { type: Schema.Types.ObjectId, ref: 'User' },
  rejectedAt: { type: Date },
  reviewNote: { type: String, maxlength: 1000 },
  rejectionReason: { type: String, maxlength: 1000 }
}, { timestamps: true });

// ✅ FIX TYPE ERRORS IN PRE-SAVE HOOK
AudiobookSchema.pre('save', function (next) {
  // Type assertion để TypeScript biết 'this' là IAudiobook
  const doc = this as IAudiobook;

  if (doc.isFree && !doc.price) {
    doc.price = 0;
  }

  // Calculate total duration from chapters
  if (doc.chapters && doc.chapters.length > 0) {
    doc.duration = doc.chapters.reduce((sum: number, ch: IChapter) => sum + ch.duration, 0);
  }

  next();
});

AudiobookSchema.index({ title: 'text', author: 'text' });
AudiobookSchema.index({ genre: 1 });
AudiobookSchema.index({ price: 1 });
AudiobookSchema.index({ totalListens: -1 });
AudiobookSchema.index({ revenue: -1 }); // ✅ THÊM INDEX CHO REVENUE
AudiobookSchema.index({ createdAt: -1 });
AudiobookSchema.index({ status: 1 }); // ✅ Index cho status để query nhanh hơn
AudiobookSchema.index({ authorId: 1 }); // ✅ THÊM: Index cho authorId

export default mongoose.model<IAudiobook>('Audiobook', AudiobookSchema);
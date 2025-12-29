import mongoose, { Schema, Document } from 'mongoose';

export interface IAccessRight extends Document {
  userId: mongoose.Types.ObjectId;
  audiobookId: mongoose.Types.ObjectId;
  grantedAt: Date;
  progress: number;        //  Tiến độ nghe (0-100%)
  lastPlayed: Date | null; //  Lần nghe cuối
  createdAt: Date;         //  Timestamp tự động
  updatedAt: Date;         //  Timestamp tự động
}

const AccessRightSchema = new Schema<IAccessRight>(
  {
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
    grantedAt: { 
      type: Date, 
      default: Date.now 
    },
    progress: { 
      type: Number, 
      default: 0,
      min: 0,
      max: 100
    },
    lastPlayed: { 
      type: Date, 
      default: null 
    }
  },
  {
    timestamps: true // Tự động tạo createdAt và updatedAt
  }
);

AccessRightSchema.index({ userId: 1, audiobookId: 1 }, { unique: true });
AccessRightSchema.index({ userId: 1, grantedAt: -1 });

export default mongoose.model<IAccessRight>('AccessRight', AccessRightSchema);
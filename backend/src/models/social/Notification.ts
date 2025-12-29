import mongoose, { Schema, Document } from 'mongoose';

export interface INotification extends Document {
  recipientId: mongoose.Types.ObjectId;
  recipientRole: 'customer' | 'author' | 'manager' | 'admin';
  type: 'order' | 'review' | 'audiobook' | 'user' | 'system' | 'report';
  title: string;
  message: string;
  link?: string; // ← THÊM FIELD NÀY
  relatedId?: mongoose.Types.ObjectId;
  relatedModel?: string;
  isRead: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const NotificationSchema = new Schema<INotification>(
  {
    recipientId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true
    },
    recipientRole: {
      type: String,
      enum: ['customer', 'author', 'manager', 'admin'],
      required: true,
      index: true
    },
    type: {
      type: String,
      enum: ['order', 'review', 'audiobook', 'user', 'system', 'report'],
      required: true
    },
    title: {
      type: String,
      required: true,
      trim: true
    },
    message: {
      type: String,
      required: true,
      trim: true
    },
    link: {
      type: String,
      trim: true
    },
    relatedId: {
      type: Schema.Types.ObjectId,
      index: true
    },
    relatedModel: {
      type: String,
      enum: ['Order', 'Review', 'Audiobook', 'User', 'ReviewReport']
    },
    isRead: {
      type: Boolean,
      default: false,
      index: true
    }
  },
  {
    timestamps: true
  }
);

// Index để query nhanh
NotificationSchema.index({ recipientId: 1, isRead: 1, createdAt: -1 });
NotificationSchema.index({ recipientId: 1, recipientRole: 1, createdAt: -1 });

export default mongoose.model<INotification>('Notification', NotificationSchema);
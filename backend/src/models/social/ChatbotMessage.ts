// src/models/social/ChatbotMessage.ts
import mongoose, { Schema, Document } from 'mongoose';

export interface IChatbotMessage extends Document {
  userId?: mongoose.Types.ObjectId;
  guestId?: string;
  content: string;
  sender: 'user' | 'bot' | 'manager' | 'guest';
  senderName?: string;
  senderEmail?: string;
  createdAt: Date;
}

const ChatbotMessageSchema = new Schema<IChatbotMessage>({
  userId: {
    type: Schema.Types.ObjectId,
    ref: 'User',
    required: false
  },
  guestId: {
    type: String,
    required: false,
    index: true
  },
  content: {
    type: String,
    required: true,
    trim: true
  },
  sender: {
    type: String,
    enum: ['user', 'bot', 'manager', 'guest'],
    required: true
  },
  senderName: {
    type: String,
    required: false,
    default: 'Guest'
  },
  senderEmail: {
    type: String,
    required: false
  },
  createdAt: {
    type: Date,
    default: Date.now,
    index: true
  }
});

// ✅ Index để tìm kiếm nhanh cho cả User và Guest
ChatbotMessageSchema.index({ userId: 1, createdAt: -1 });
ChatbotMessageSchema.index({ guestId: 1, createdAt: -1 });
ChatbotMessageSchema.index({ createdAt: -1 });

// ✅ Validation: Phải có ít nhất userId hoặc guestId
ChatbotMessageSchema.pre('save', function(next) {
  if (!this.userId && !this.guestId) {
    next(new Error('Either userId or guestId must be provided'));
  } else {
    next();
  }
});

const ChatbotMessage = mongoose.model<IChatbotMessage>('ChatbotMessage', ChatbotMessageSchema);

export default ChatbotMessage;
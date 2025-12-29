import mongoose, { Schema, Document } from 'mongoose';

export interface IChatbotAnalytics extends Document {
  date: Date;
  totalMessages: number;
  userMessages: number;
  botMessages: number;
  uniqueUsers: number;
  averageResponseTime: number;
  errorCount: number;
  successRate: number;
}

const ChatbotAnalyticsSchema = new Schema<IChatbotAnalytics>({
  date: { type: Date, required: true, unique: true, index: true },
  totalMessages: { type: Number, default: 0 },
  userMessages: { type: Number, default: 0 },
  botMessages: { type: Number, default: 0 },
  uniqueUsers: { type: Number, default: 0 },
  averageResponseTime: { type: Number, default: 0 },
  errorCount: { type: Number, default: 0 },
  successRate: { type: Number, default: 100 }
});

export default mongoose.model<IChatbotAnalytics>('ChatbotAnalytics', ChatbotAnalyticsSchema);
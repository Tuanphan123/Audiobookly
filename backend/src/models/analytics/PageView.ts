import mongoose, { Schema, Document } from 'mongoose';

export interface IPageView extends Document {
    userId?: mongoose.Types.ObjectId;
    sessionId: string;
    page: string;
    referrer?: string;
    userAgent?: string;
    ipAddress?: string;
    duration?: number;
    createdAt: Date;
}

const PageViewSchema = new Schema<IPageView>({
    userId: { type: Schema.Types.ObjectId, ref: 'User' },
    sessionId: { type: String, required: true, index: true },
    page: { type: String, required: true, index: true },
    referrer: { type: String },
    userAgent: { type: String },
    ipAddress: { type: String },
    duration: { type: Number },
    createdAt: { type: Date, default: Date.now, index: true, expires: '90d' }
});

PageViewSchema.index({ createdAt: 1, page: 1 });
PageViewSchema.index({ userId: 1, createdAt: -1 });

export default mongoose.model<IPageView>('PageView', PageViewSchema);
import mongoose, { Schema, Document } from 'mongoose';

export interface IConversionFunnel extends Document {
    userId?: mongoose.Types.ObjectId;
    sessionId: string;
    audiobookId: mongoose.Types.ObjectId;
    step: 'view' | 'add_to_cart' | 'checkout' | 'purchase';
    metadata?: any;
    createdAt: Date;
}

const ConversionFunnelSchema = new Schema<IConversionFunnel>({
    userId: { type: Schema.Types.ObjectId, ref: 'User' },
    sessionId: { type: String, required: true, index: true },
    audiobookId: { type: Schema.Types.ObjectId, ref: 'Audiobook', required: true, index: true },
    step: {
        type: String,
        enum: ['view', 'add_to_cart', 'checkout', 'purchase'],
        required: true,
        index: true
    },
    metadata: { type: Schema.Types.Mixed },
    createdAt: { type: Date, default: Date.now, index: true }
});

ConversionFunnelSchema.index({ sessionId: 1, audiobookId: 1, step: 1 });
ConversionFunnelSchema.index({ createdAt: 1, step: 1 });

export default mongoose.model<IConversionFunnel>('ConversionFunnel', ConversionFunnelSchema);
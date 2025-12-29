import mongoose, { Schema, Document } from 'mongoose';

export interface IAudiobookSubmission extends Document {
    audiobookId: mongoose.Types.ObjectId;
    authorId: mongoose.Types.ObjectId;
    status: 'pending' | 'approved' | 'rejected';
    submittedAt: Date;
    reviewedAt?: Date;
    reviewedBy?: mongoose.Types.ObjectId;
    rejectionReason?: string;
    metadata: {
        title: string;
        author: string;
        description: string;
        genre: string;
        price: number;
    };
}

const AudiobookSubmissionSchema = new Schema<IAudiobookSubmission>({
    audiobookId: { type: Schema.Types.ObjectId, ref: 'Audiobook', required: true },
    authorId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    status: {
        type: String,
        enum: ['pending', 'approved', 'rejected'],
        default: 'pending'
    },
    submittedAt: { type: Date, default: Date.now },
    reviewedAt: { type: Date },
    reviewedBy: { type: Schema.Types.ObjectId, ref: 'User' },
    rejectionReason: { type: String },
    metadata: {
        title: { type: String, required: true },
        author: { type: String, required: true },
        description: { type: String, required: true },
        genre: { type: String, required: true },
        price: { type: Number, required: true }
    }
}, { timestamps: true });

AudiobookSubmissionSchema.index({ status: 1, submittedAt: -1 });
AudiobookSubmissionSchema.index({ authorId: 1 });

export default mongoose.model<IAudiobookSubmission>('AudiobookSubmission', AudiobookSubmissionSchema);
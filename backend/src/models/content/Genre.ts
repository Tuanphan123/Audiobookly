import mongoose, { Schema, Document } from 'mongoose';

export interface IGenre extends Document {
    name: string;
    slug: string;
    description?: string;
    isActive: boolean;
    audiobookCount: number;
    createdAt: Date;
    updatedAt: Date;
}

const GenreSchema = new Schema<IGenre>({
    name: { type: String, required: true, unique: true, maxlength: 100 },
    slug: { type: String, required: true, unique: true, maxlength: 100 },
    description: { type: String, maxlength: 500 },
    isActive: { type: Boolean, default: true },
    audiobookCount: { type: Number, default: 0 }
}, { timestamps: true });

GenreSchema.index({ slug: 1 });
GenreSchema.index({ isActive: 1 });

export default mongoose.model<IGenre>('Genre', GenreSchema);
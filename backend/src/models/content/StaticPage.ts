import mongoose, { Schema, Document } from 'mongoose';

export interface IStaticPage extends Document {
    slug: string;
    title: string;
    content: string;
    metaDescription?: string;
    isPublished: boolean;
    lastEditedBy?: mongoose.Types.ObjectId;
    createdAt: Date;
    updatedAt: Date;
}

const StaticPageSchema = new Schema<IStaticPage>({
    slug: { type: String, required: true, unique: true, maxlength: 100 },
    title: { type: String, required: true, maxlength: 255 },
    content: { type: String, required: true },
    metaDescription: { type: String, maxlength: 500 },
    isPublished: { type: Boolean, default: false },
    lastEditedBy: { type: Schema.Types.ObjectId, ref: 'User' }
}, { timestamps: true });

StaticPageSchema.index({ slug: 1 });
StaticPageSchema.index({ isPublished: 1 });

export default mongoose.model<IStaticPage>('StaticPage', StaticPageSchema);
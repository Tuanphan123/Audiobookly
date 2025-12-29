import mongoose, { Schema, Document, Types } from 'mongoose';

export interface IBankAccount {
    bankName: string;
    accountNumber: string;
    accountHolder: string;
}

export interface IAuthorStats {
    totalAudiobooks: number;
    totalFollowers: number;
    totalListens: number;
    averageRating: number;
}

export interface IAuthor extends Document {
    _id: Types.ObjectId;
    userId: Types.ObjectId;
    bio?: string;
    profileImage?: string;
    
    // Các field mới
    phone?: string;
    location?: string;
    specialization?: string;
    yearsOfExperience?: number;
    
    socialLinks?: {
        facebook?: string;
        twitter?: string;
        instagram?: string;
        website?: string;
    };

    bankAccount?: IBankAccount;
    stats?: IAuthorStats;
    
    isVerified: boolean;
    totalBooks: number;
    totalRevenue: number;
    createdAt: Date;
    updatedAt: Date;
}

const AuthorSchema = new Schema<IAuthor>({
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    bio: { type: String, maxlength: 2000 },
    profileImage: { type: String },
    
    // Các field mới
    phone: { type: String, default: '' },
    location: { type: String, default: '' },
    specialization: { type: String, default: '' },
    yearsOfExperience: { type: Number, min: 0, max: 99, default: 0 },
    
    socialLinks: {
        facebook: { type: String },
        twitter: { type: String },
        instagram: { type: String },
        website: { type: String }
    },

    bankAccount: {
        bankName: { type: String },
        accountNumber: { type: String },
        accountHolder: { type: String }
    },
    
    stats: {
        totalAudiobooks: { type: Number, default: 0 },
        totalFollowers: { type: Number, default: 0 },
        totalListens: { type: Number, default: 0 },
        averageRating: { type: Number, default: 0 }
    },
    
    isVerified: { type: Boolean, default: false },
    totalBooks: { type: Number, default: 0 },
    totalRevenue: { type: Number, default: 0 }
}, { timestamps: true });

AuthorSchema.index({ userId: 1 });
AuthorSchema.index({ isVerified: 1 });

// ✅ FIX: Export default
const Author = mongoose.model<IAuthor>('Author', AuthorSchema);
export default Author;
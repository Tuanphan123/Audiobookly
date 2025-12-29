import mongoose, { Schema, Document, Types } from 'mongoose';

export interface IUser extends Document {
  _id: Types.ObjectId;
  name: string;
  fullName?: string; 
  email: string;
  password: string;
  phone?: string | undefined;
  address?: string | undefined;
  dateOfBirth?: Date | undefined;
  avatar?: string;
  role: 'user' | 'manager' | 'admin' | 'author';
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const UserSchema = new Schema<IUser>({
  name: { type: String, required: true, maxlength: 100 },
  fullName: { type: String, maxlength: 100 },  
  email: { type: String, required: true, unique: true, maxlength: 100 },
  password: { type: String, required: true },
  phone: { type: String, maxlength: 20 },
  address: { type: String, maxlength: 500 },
  dateOfBirth: { type: Date },
  avatar: { type: String, maxlength: 255 },
  role: {
    type: String,
    enum: ['user', 'manager', 'admin', 'author'],
    default: 'user'
  },
  isActive: { type: Boolean, default: true }
}, { timestamps: true });

// Index for performance
UserSchema.index({ email: 1 });
UserSchema.index({ role: 1 });

export default mongoose.model<IUser>('User', UserSchema);
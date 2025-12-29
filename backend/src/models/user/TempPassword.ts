import mongoose, { Schema, Document } from 'mongoose';

export interface ITempPassword extends Document {
  email: string;
  tempPassword: string;
  expiresAt: Date;
  createdAt: Date;
}

const TempPasswordSchema = new Schema<ITempPassword>({
  email: { type: String, required: true },
  tempPassword: { type: String, required: true },
  expiresAt: { type: Date, required: true },
  createdAt: { type: Date, default: Date.now }
});

export default mongoose.model<ITempPassword>('TempPassword', TempPasswordSchema);
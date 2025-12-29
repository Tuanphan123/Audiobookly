import mongoose, { Schema, Document } from 'mongoose';

export interface ICoupon extends Document {
  code: string;
  discountType: 'percentage' | 'fixed';
  discountValue: number;
  validFrom: Date;
  validTo: Date;
  minOrderValue: number;
  maxDiscount?: number;
  usageLimit: number;
  usedCount: number;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const CouponSchema = new Schema<ICoupon>({
  code: { type: String, required: true, unique: true, uppercase: true, maxlength: 50 },
  discountType: { type: String, enum: ['percentage', 'fixed'], required: true },
  discountValue: { type: Number, required: true, min: 0 },
  validFrom: { type: Date, required: true },
  validTo: { type: Date, required: true },
  minOrderValue: { type: Number, required: true, default: 0 },
  maxDiscount: { type: Number },
  usageLimit: { type: Number, required: true, default: 1 },
  usedCount: { type: Number, default: 0 },
  isActive: { type: Boolean, default: true }
}, { timestamps: true });

CouponSchema.index({ code: 1 });
CouponSchema.index({ validFrom: 1, validTo: 1 });
CouponSchema.index({ isActive: 1 });

export default mongoose.model<ICoupon>('Coupon', CouponSchema);
import mongoose, { Schema, Document } from 'mongoose';

export interface IUserCoupon extends Document {
  userId: mongoose.Types.ObjectId;
  couponId: mongoose.Types.ObjectId;
  usedCount: number;
  used: boolean;
  lastUsedAt?: Date;
  createdAt: Date;
}

const UserCouponSchema = new Schema<IUserCoupon>({
  userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  couponId: { type: Schema.Types.ObjectId, ref: 'Coupon', required: true },
  usedCount: { type: Number, default: 0 },
  used: { type: Boolean, default: false },
  lastUsedAt: { type: Date }
}, { timestamps: true });

UserCouponSchema.index({ userId: 1, couponId: 1 }, { unique: true });
UserCouponSchema.index({ couponId: 1 });

export default mongoose.model<IUserCoupon>('UserCoupon', UserCouponSchema);
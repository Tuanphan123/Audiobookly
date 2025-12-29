import mongoose, { Schema, Document } from 'mongoose';

export interface IAdminActivityLog extends Document {
  adminId: mongoose.Types.ObjectId;
  action: 'CREATE' | 'UPDATE' | 'DELETE' | 'VIEW';
  targetType: 'AUDIOBOOK' | 'USER' | 'ORDER' | 'COUPON';
  targetId?: mongoose.Types.ObjectId;
  details: {
    before?: any;
    after?: any;
    metadata?: any;
  };
  ipAddress?: string;
  userAgent?: string;
  createdAt: Date;
}

const AdminActivityLogSchema = new Schema<IAdminActivityLog>({
  adminId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  action: {
    type: String,
    enum: ['CREATE', 'UPDATE', 'DELETE', 'VIEW'],
    required: true
  },
  targetType: {
    type: String,
    enum: ['AUDIOBOOK', 'USER', 'ORDER', 'COUPON'],
    required: true
  },
  targetId: { type: Schema.Types.ObjectId },
  details: {
    before: { type: Schema.Types.Mixed },
    after: { type: Schema.Types.Mixed },
    metadata: { type: Schema.Types.Mixed }
  },
  ipAddress: { type: String, maxlength: 45 },
  userAgent: { type: String, maxlength: 500 },
  createdAt: { type: Date, default: Date.now, expires: '90d' } // Auto delete after 90 days
});

AdminActivityLogSchema.index({ adminId: 1, createdAt: -1 });
AdminActivityLogSchema.index({ targetType: 1, targetId: 1 });

export default mongoose.model<IAdminActivityLog>('AdminActivityLog', AdminActivityLogSchema);
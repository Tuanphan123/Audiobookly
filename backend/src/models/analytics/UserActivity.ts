import mongoose, { Schema, Document } from 'mongoose';

export interface IUserActivity extends Document {
  userId: mongoose.Types.ObjectId;
  activityType: 'demo_play' | 'full_play' | 'purchase' | 'view' | 'account_activated' | 'account_suspended' | 'role_changed';
  audiobookId?: mongoose.Types.ObjectId;
  metadata?: any;
  createdAt: Date;
}

const UserActivitySchema = new Schema<IUserActivity>({
  userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  activityType: { 
      type: String, 
    enum: ['demo_play', 'full_play', 'purchase', 'view', 'account_activated', 'account_suspended', 'role_changed'],
      required: true 
    },  
  audiobookId: { type: Schema.Types.ObjectId, ref: 'Audiobook' },
  metadata: { type: Schema.Types.Mixed },
  createdAt: { type: Date, default: Date.now }
});

UserActivitySchema.index({ activityType: 1, audiobookId: 1, createdAt: -1 });

export default mongoose.model<IUserActivity>('UserActivity', UserActivitySchema);
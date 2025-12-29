import mongoose, { Schema, Document } from 'mongoose';

export interface IAudiobookStats extends Document {
  audiobookId: mongoose.Types.ObjectId;
  demoPlays: number;
  purchases: number;
  revenue: number;
  date: Date;
}

const AudiobookStatsSchema = new Schema<IAudiobookStats>({
  audiobookId: { type: Schema.Types.ObjectId, ref: 'Audiobook', required: true },
  demoPlays: { type: Number, default: 0 },
  purchases: { type: Number, default: 0 },
  revenue: { type: Number, default: 0 },
  date: { type: Date, required: true }
});

AudiobookStatsSchema.index({ audiobookId: 1, date: 1 });
AudiobookStatsSchema.index({ date: 1 });

export default mongoose.model<IAudiobookStats>('AudiobookStats', AudiobookStatsSchema);

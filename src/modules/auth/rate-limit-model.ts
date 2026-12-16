import mongoose, { Schema, type Document, type Model } from "mongoose";

export interface IRateLimitRecord extends Document {
  key: string;
  attempts: number;
  expiresAt: Date;
}

const RateLimitRecordSchema = new Schema<IRateLimitRecord>({
  key: {
    type: String,
    required: true,
    unique: true,
  },
  attempts: {
    type: Number,
    required: true,
    default: 1,
  },
  expiresAt: {
    type: Date,
    required: true,
  },
});

// TTL index automatically removes expired rate limit documents
RateLimitRecordSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export const RateLimitRecordModel: Model<IRateLimitRecord> =
  mongoose.models.RateLimitRecord ||
  mongoose.model<IRateLimitRecord>("RateLimitRecord", RateLimitRecordSchema);

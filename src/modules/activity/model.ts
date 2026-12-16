import mongoose, { Schema, type Document, type Model } from "mongoose";

export const ACTIVITY_RESOURCE_TYPES = [
  "AUTH",
  "PRODUCT",
  "CATEGORY",
  "COLLECTION",
  "ARTICLE",
  "MEDIA",
  "HOMEPAGE",
  "SETTINGS",
  "AFFILIATE",
  "ACCOUNT",
] as const;

export type ActivityResourceType = (typeof ACTIVITY_RESOURCE_TYPES)[number];

export interface IActivityLog extends Document {
  _id: mongoose.Types.ObjectId;
  userId: mongoose.Types.ObjectId;
  actorName: string;
  action: string;
  resourceType: ActivityResourceType;
  resourceId: string | null;
  description: string;
  timestamp: Date;
}

const ActivityLogSchema = new Schema<IActivityLog>({
  userId: {
    type: Schema.Types.ObjectId,
    ref: "User",
    required: true,
    index: true,
  },
  actorName: {
    type: String,
    required: true,
    trim: true,
  },
  action: {
    type: String,
    required: true,
    trim: true,
    index: true,
  },
  resourceType: {
    type: String,
    enum: ACTIVITY_RESOURCE_TYPES,
    required: true,
    index: true,
  },
  resourceId: {
    type: String,
    default: null,
  },
  description: {
    type: String,
    required: true,
    trim: true,
    maxlength: 500,
  },
  timestamp: {
    type: Date,
    default: Date.now,
    required: true,
  },
});

ActivityLogSchema.index({ timestamp: -1 });
ActivityLogSchema.index({ userId: 1, timestamp: -1 });
ActivityLogSchema.index({ resourceType: 1, timestamp: -1 });

export const ActivityLogModel: Model<IActivityLog> =
  mongoose.models.ActivityLog ||
  mongoose.model<IActivityLog>("ActivityLog", ActivityLogSchema);

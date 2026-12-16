import mongoose, { Schema, type Document, type Model } from "mongoose";

export const ANALYTICS_RESOURCE_TYPES = [
  "PRODUCT",
  "COLLECTION",
  "ARTICLE",
] as const;

export type AnalyticsResourceType = (typeof ANALYTICS_RESOURCE_TYPES)[number];

export interface IAnalyticsDaily extends Document {
  date: string; // YYYY-MM-DD
  resourceType: AnalyticsResourceType;
  resourceId: mongoose.Types.ObjectId;
  views: number;
  affiliateClicks: number;
}

const AnalyticsDailySchema = new Schema<IAnalyticsDaily>({
  date: {
    type: String,
    required: true,
  },
  resourceType: {
    type: String,
    enum: ANALYTICS_RESOURCE_TYPES,
    required: true,
  },
  resourceId: {
    type: Schema.Types.ObjectId,
    required: true,
  },
  views: {
    type: Number,
    default: 0,
    min: 0,
  },
  affiliateClicks: {
    type: Number,
    default: 0,
    min: 0,
  },
});

AnalyticsDailySchema.index(
  { date: 1, resourceType: 1, resourceId: 1 },
  { unique: true }
);

export const AnalyticsDailyModel: Model<IAnalyticsDaily> =
  mongoose.models.AnalyticsDaily ||
  mongoose.model<IAnalyticsDaily>("AnalyticsDaily", AnalyticsDailySchema);

import mongoose, { Schema, type Document, type Model } from "mongoose";
import { CONTENT_STATUSES, type ContentStatus } from "@/config/constants";

export interface ICollection extends Document {
  _id: mongoose.Types.ObjectId;
  title: string;
  slug: string;
  description: string;
  coverImageId: mongoose.Types.ObjectId | null;
  productIds: mongoose.Types.ObjectId[];
  featured: boolean;
  displayOrder: number;
  status: ContentStatus;
  seo: {
    title: string;
    description: string;
  };
  createdBy: mongoose.Types.ObjectId;
  updatedBy: mongoose.Types.ObjectId;
  publishedAt: Date | null;
  version: number;
  createdAt: Date;
  updatedAt: Date;
}

const CollectionSchema = new Schema<ICollection>(
  {
    title: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 160,
    },
    slug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      maxlength: 140,
    },
    description: {
      type: String,
      default: "",
      trim: true,
      maxlength: 2000,
    },
    coverImageId: {
      type: Schema.Types.ObjectId,
      ref: "Media",
      default: null,
    },
    productIds: {
      type: [Schema.Types.ObjectId],
      ref: "Product",
      default: [],
    },
    featured: {
      type: Boolean,
      default: false,
    },
    displayOrder: {
      type: Number,
      default: 0,
    },
    status: {
      type: String,
      enum: CONTENT_STATUSES,
      default: "DRAFT",
      index: true,
    },
    seo: {
      title: { type: String, default: "", trim: true, maxlength: 160 },
      description: { type: String, default: "", trim: true, maxlength: 320 },
    },
    createdBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    updatedBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    publishedAt: {
      type: Date,
      default: null,
    },
    version: {
      type: Number,
      default: 1,
      required: true,
    },
  },
  { timestamps: true }
);

CollectionSchema.index({ status: 1, displayOrder: 1 });
CollectionSchema.index({ status: 1, featured: 1, displayOrder: 1 });
CollectionSchema.index({ title: "text", description: "text" });

export const CollectionModel: Model<ICollection> =
  mongoose.models.Collection ||
  mongoose.model<ICollection>("Collection", CollectionSchema);

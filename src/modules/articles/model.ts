import mongoose, { Schema, type Document, type Model } from "mongoose";
import { CONTENT_STATUSES, type ContentStatus } from "@/config/constants";

export interface IArticle extends Document {
  _id: mongoose.Types.ObjectId;
  title: string;
  slug: string;
  excerpt: string;
  content: string;
  featuredImageId: mongoose.Types.ObjectId | null;
  authorId: mongoose.Types.ObjectId;
  categoryId: mongoose.Types.ObjectId | null;
  tags: string[];
  relatedProductIds: mongoose.Types.ObjectId[];
  relatedCollectionIds: mongoose.Types.ObjectId[];
  featured: boolean;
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

const ArticleSchema = new Schema<IArticle>(
  {
    title: {
      type: String,
      required: true,
      trim: true,
      minlength: 3,
      maxlength: 200,
    },
    slug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      maxlength: 140,
    },
    excerpt: {
      type: String,
      required: true,
      trim: true,
      maxlength: 500,
    },
    content: {
      type: String,
      required: true,
      maxlength: 100000,
    },
    featuredImageId: {
      type: Schema.Types.ObjectId,
      ref: "Media",
      default: null,
    },
    authorId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    categoryId: {
      type: Schema.Types.ObjectId,
      ref: "Category",
      default: null,
      index: true,
    },
    tags: {
      type: [String],
      default: [],
    },
    relatedProductIds: {
      type: [Schema.Types.ObjectId],
      ref: "Product",
      default: [],
    },
    relatedCollectionIds: {
      type: [Schema.Types.ObjectId],
      ref: "Collection",
      default: [],
    },
    featured: {
      type: Boolean,
      default: false,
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

ArticleSchema.index({ status: 1, publishedAt: -1 });
ArticleSchema.index({ status: 1, featured: 1, publishedAt: -1 });
ArticleSchema.index({ title: "text", excerpt: "text", tags: "text" });

export const ArticleModel: Model<IArticle> =
  mongoose.models.Article || mongoose.model<IArticle>("Article", ArticleSchema);

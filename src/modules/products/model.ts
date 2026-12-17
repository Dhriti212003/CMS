import mongoose, { Schema, type Document, type Model } from "mongoose";
import {
  CONTENT_STATUSES,
  PRODUCT_TYPES,
  type ContentStatus,
  type ProductType,
} from "@/config/constants";

export interface IProductBookDetails {
  author: string;
  genre: string;
  edition: string;
  isbn: string;
  readingPreferences: string;
}

export interface IProductAffiliate {
  url: string;
  isActive: boolean;
  updatedAt: Date | null;
}

export interface IProductSeo {
  title: string;
  description: string;
  socialImageId: mongoose.Types.ObjectId | null;
}

export interface IProduct extends Document {
  _id: mongoose.Types.ObjectId;
  name: string;
  slug: string;
  brand: string;
  productType: ProductType;
  bookDetails: IProductBookDetails;
  sourceInformation: string;
  lastReviewedAt: Date | null;
  shortDescription: string;
  description: string;
  categoryId: mongoose.Types.ObjectId;
  subcategoryId: mongoose.Types.ObjectId | null;
  tags: string[];
  mainImageId: mongoose.Types.ObjectId | null;
  imageIds: mongoose.Types.ObjectId[];
  recommendationReason: string;
  features: string[];
  benefits: string[];
  pros: string[];
  cons: string[];
  useCases: string[];
  targetAudience: string[];
  considerations: string[];
  affiliate: IProductAffiliate;
  featured: boolean;
  trending: boolean;
  showOnHomepage: boolean;
  displayOrder: number;
  status: ContentStatus;
  seo: IProductSeo;
  createdBy: mongoose.Types.ObjectId;
  updatedBy: mongoose.Types.ObjectId;
  publishedAt: Date | null;
  version: number;
  createdAt: Date;
  updatedAt: Date;
}

const ProductSchema = new Schema<IProduct>(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 180,
    },
    slug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      maxlength: 140,
    },
    brand: {
      type: String,
      default: "",
      trim: true,
      maxlength: 100,
    },
    productType: {
      type: String,
      enum: PRODUCT_TYPES,
      default: "GENERAL",
      index: true,
    },
    bookDetails: {
      author: { type: String, default: "", trim: true, maxlength: 200 },
      genre: { type: String, default: "", trim: true, maxlength: 120 },
      edition: { type: String, default: "", trim: true, maxlength: 120 },
      isbn: { type: String, default: "", trim: true, maxlength: 20 },
      readingPreferences: {
        type: String,
        default: "",
        trim: true,
        maxlength: 1000,
      },
    },
    sourceInformation: {
      type: String,
      default: "",
      trim: true,
      maxlength: 2000,
    },
    lastReviewedAt: {
      type: Date,
      default: null,
    },
    shortDescription: {
      type: String,
      required: true,
      trim: true,
      maxlength: 360,
    },
    description: {
      type: String,
      required: true,
      trim: true,
      maxlength: 8000,
    },
    categoryId: {
      type: Schema.Types.ObjectId,
      ref: "Category",
      required: true,
      index: true,
    },
    subcategoryId: {
      type: Schema.Types.ObjectId,
      ref: "Category",
      default: null,
    },
    tags: {
      type: [String],
      default: [],
    },
    mainImageId: {
      type: Schema.Types.ObjectId,
      ref: "Media",
      default: null,
    },
    imageIds: {
      type: [Schema.Types.ObjectId],
      ref: "Media",
      default: [],
    },
    recommendationReason: {
      type: String,
      default: "",
      trim: true,
      maxlength: 3000,
    },
    features: { type: [String], default: [] },
    benefits: { type: [String], default: [] },
    pros: { type: [String], default: [] },
    cons: { type: [String], default: [] },
    useCases: { type: [String], default: [] },
    targetAudience: { type: [String], default: [] },
    considerations: { type: [String], default: [] },
    affiliate: {
      url: { type: String, default: "", trim: true, maxlength: 1000 },
      isActive: { type: Boolean, default: false },
      updatedAt: { type: Date, default: null },
    },
    featured: { type: Boolean, default: false },
    trending: { type: Boolean, default: false },
    showOnHomepage: { type: Boolean, default: false },
    displayOrder: { type: Number, default: 0 },
    status: {
      type: String,
      enum: CONTENT_STATUSES,
      default: "DRAFT",
      index: true,
    },
    seo: {
      title: { type: String, default: "", trim: true, maxlength: 160 },
      description: { type: String, default: "", trim: true, maxlength: 320 },
      socialImageId: {
        type: Schema.Types.ObjectId,
        ref: "Media",
        default: null,
      },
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

ProductSchema.index({ status: 1, publishedAt: -1 });
ProductSchema.index({ status: 1, categoryId: 1, displayOrder: 1 });
ProductSchema.index({ status: 1, featured: 1, displayOrder: 1 });
ProductSchema.index({ status: 1, trending: 1, displayOrder: 1 });
ProductSchema.index({
  name: "text",
  shortDescription: "text",
  description: "text",
  tags: "text",
});

export const ProductModel: Model<IProduct> =
  mongoose.models.Product || mongoose.model<IProduct>("Product", ProductSchema);

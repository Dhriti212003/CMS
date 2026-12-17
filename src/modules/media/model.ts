import mongoose, { Schema, type Document, type Model } from "mongoose";
import {
  ASSET_TYPES,
  COMMERCIAL_USE_STATUSES,
  MEDIA_LICENSE_TYPES,
  MEDIA_VERIFICATION_STATUSES,
  type AssetType,
  type CommercialUseStatus,
  type MediaLicenseType,
  type MediaVerificationStatus,
} from "@/config/constants";

export interface IMedia extends Document {
  _id: mongoose.Types.ObjectId;
  title: string;
  originalFileName: string;
  fileName: string;
  data: Buffer;
  mimeType: string;
  originalSize: number;
  size: number;
  width: number;
  height: number;
  altText: string;
  source: string;
  sourceUrl: string;
  creator: string;
  licenseType: MediaLicenseType;
  licenseUrl: string;
  licenseInformation: string;
  attributionRequirements: string;
  commercialUse: CommercialUseStatus;
  assetType: AssetType;
  verificationStatus: MediaVerificationStatus;
  verificationNotes: string;
  verifiedBy: mongoose.Types.ObjectId | null;
  verifiedAt: Date | null;
  uploadedBy: mongoose.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const MediaSchema = new Schema<IMedia>(
  {
    title: {
      type: String,
      default: "",
      trim: true,
      maxlength: 200,
    },
    originalFileName: {
      type: String,
      required: true,
      trim: true,
      maxlength: 255,
    },
    fileName: {
      type: String,
      required: true,
      trim: true,
      maxlength: 255,
    },
    data: {
      type: Buffer,
      required: true,
      select: false, // Never pull binary buffers in normal metadata queries
    },
    mimeType: {
      type: String,
      required: true,
      enum: ["image/webp", "image/jpeg", "image/png"],
    },
    originalSize: {
      type: Number,
      required: true,
      min: 1,
    },
    size: {
      type: Number,
      required: true,
      min: 1,
    },
    width: {
      type: Number,
      required: true,
      min: 1,
    },
    height: {
      type: Number,
      required: true,
      min: 1,
    },
    altText: {
      type: String,
      default: "",
      trim: true,
      maxlength: 300,
    },
    source: {
      type: String,
      default: "",
      trim: true,
      maxlength: 300,
    },
    sourceUrl: {
      type: String,
      default: "",
      trim: true,
      maxlength: 1000,
    },
    creator: {
      type: String,
      default: "",
      trim: true,
      maxlength: 200,
    },
    licenseType: {
      type: String,
      enum: MEDIA_LICENSE_TYPES,
      default: "UNKNOWN",
      index: true,
    },
    licenseUrl: {
      type: String,
      default: "",
      trim: true,
      maxlength: 1000,
    },
    licenseInformation: {
      type: String,
      default: "",
      trim: true,
      maxlength: 500,
    },
    attributionRequirements: {
      type: String,
      default: "",
      trim: true,
      maxlength: 1000,
    },
    commercialUse: {
      type: String,
      enum: COMMERCIAL_USE_STATUSES,
      default: "UNKNOWN",
      index: true,
    },
    assetType: {
      type: String,
      enum: ASSET_TYPES,
      default: "ORIGINAL_PHOTOGRAPHY",
      index: true,
    },
    verificationStatus: {
      type: String,
      enum: MEDIA_VERIFICATION_STATUSES,
      default: "PENDING",
      index: true,
    },
    verificationNotes: {
      type: String,
      default: "",
      trim: true,
      maxlength: 1000,
    },
    verifiedBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    verifiedAt: {
      type: Date,
      default: null,
    },
    uploadedBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
  },
  { timestamps: true }
);

MediaSchema.index({ createdAt: -1 });
MediaSchema.index({ verificationStatus: 1, commercialUse: 1, assetType: 1 });
MediaSchema.index({
  fileName: "text",
  originalFileName: "text",
  title: "text",
  altText: "text",
  creator: "text",
  source: "text",
});

export const MediaModel: Model<IMedia> =
  mongoose.models.Media || mongoose.model<IMedia>("Media", MediaSchema);

import mongoose, { Schema, type Document, type Model } from "mongoose";

export interface IMedia extends Document {
  _id: mongoose.Types.ObjectId;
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
  licenseInformation: string;
  uploadedBy: mongoose.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const MediaSchema = new Schema<IMedia>(
  {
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
    licenseInformation: {
      type: String,
      default: "",
      trim: true,
      maxlength: 500,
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
MediaSchema.index({ fileName: "text", altText: "text", originalFileName: "text" });

export const MediaModel: Model<IMedia> =
  mongoose.models.Media || mongoose.model<IMedia>("Media", MediaSchema);

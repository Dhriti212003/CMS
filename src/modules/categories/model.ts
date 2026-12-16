import mongoose, { Schema, type Document, type Model } from "mongoose";

export interface ICategorySeo {
  title?: string;
  description?: string;
}

export interface ICategory extends Document {
  _id: mongoose.Types.ObjectId;
  name: string;
  slug: string;
  description: string;
  imageId: mongoose.Types.ObjectId | null;
  parentCategoryId: mongoose.Types.ObjectId | null;
  displayOrder: number;
  isActive: boolean;
  showInNavigation: boolean;
  featured: boolean;
  seo: ICategorySeo;
  createdBy: mongoose.Types.ObjectId;
  updatedBy: mongoose.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const CategorySchema = new Schema<ICategory>(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 100,
    },
    slug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      maxlength: 120,
    },
    description: {
      type: String,
      default: "",
      trim: true,
      maxlength: 1000,
    },
    imageId: {
      type: Schema.Types.ObjectId,
      ref: "Media",
      default: null,
    },
    parentCategoryId: {
      type: Schema.Types.ObjectId,
      ref: "Category",
      default: null,
      index: true,
    },
    displayOrder: {
      type: Number,
      default: 0,
    },
    isActive: {
      type: Boolean,
      default: true,
      index: true,
    },
    showInNavigation: {
      type: Boolean,
      default: true,
    },
    featured: {
      type: Boolean,
      default: false,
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
  },
  { timestamps: true }
);

CategorySchema.index({ isActive: 1, showInNavigation: 1, displayOrder: 1 });
CategorySchema.index({ isActive: 1, featured: 1, displayOrder: 1 });
CategorySchema.index({ name: "text", description: "text" });

export const CategoryModel: Model<ICategory> =
  mongoose.models.Category ||
  mongoose.model<ICategory>("Category", CategorySchema);

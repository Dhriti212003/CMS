import mongoose, { Schema, type Document, type Model } from "mongoose";
import {
  AMAZON_PROGRAM_STATUSES,
  HOMEPAGE_SECTION_TYPES,
  type AmazonProgramStatus,
  type HomepageSectionType,
} from "@/config/constants";

export interface IHomepageSectionConfig {
  id: string;
  type: HomepageSectionType;
  heading: string;
  description: string;
  enabled: boolean;
  displayOrder: number;
  imageId: mongoose.Types.ObjectId | null;
  ctaText: string;
  ctaHref: string;
  secondaryCtaText: string;
  secondaryCtaHref: string;
  selectedProductIds: mongoose.Types.ObjectId[];
  selectedCategoryIds: mongoose.Types.ObjectId[];
  selectedCollectionIds: mongoose.Types.ObjectId[];
  selectedArticleIds: mongoose.Types.ObjectId[];
}

export interface ISocialLinks {
  pinterest: string;
  instagram: string;
  youtube: string;
  x: string;
}

export interface IFooterLink {
  label: string;
  href: string;
}

export interface ISiteSettings extends Document {
  key: string;
  siteName: string;
  siteTagline: string;
  siteDescription: string;
  logoId: mongoose.Types.ObjectId | null;
  faviconId: mongoose.Types.ObjectId | null;
  contactEmail: string;
  copyrightText: string;
  socialLinks: ISocialLinks;
  homepageSections: IHomepageSectionConfig[];
  navigationSettings: {
    visibleCategoryIds: mongoose.Types.ObjectId[];
    footerLinks: IFooterLink[];
  };
  seoDefaults: {
    title: string;
    description: string;
    socialImageId: mongoose.Types.ObjectId | null;
    canonicalBaseUrl: string;
  };
  legalContent: {
    about: string;
    contact: string;
    privacyPolicy: string;
    termsAndConditions: string;
    affiliateDisclosure: string;
    methodology: string;
  };
  legalReviewedAt: Date | null;
  affiliateSettings: {
    affiliateEnabled: boolean;
    amazonProgramStatus: AmazonProgramStatus;
    disclosureShort: string;
    ctaLabel: string;
  };
  analyticsSettings: {
    analyticsEnabled: boolean;
    gaMeasurementId: string;
    firstPartyCountersEnabled: boolean;
  };
  featureFlags: {
    showTrendingSection: boolean;
    showTrustSection: boolean;
    showBuyingGuides: boolean;
  };
  version: number;
  updatedBy: mongoose.Types.ObjectId | null;
  createdAt: Date;
  updatedAt: Date;
}

const HomepageSectionSchema = new Schema<IHomepageSectionConfig>(
  {
    id: { type: String, required: true },
    type: {
      type: String,
      enum: HOMEPAGE_SECTION_TYPES,
      required: true,
    },
    heading: { type: String, default: "", trim: true, maxlength: 200 },
    description: { type: String, default: "", trim: true, maxlength: 1200 },
    enabled: { type: Boolean, default: true },
    displayOrder: { type: Number, default: 0 },
    imageId: { type: Schema.Types.ObjectId, ref: "Media", default: null },
    ctaText: { type: String, default: "", trim: true, maxlength: 80 },
    ctaHref: { type: String, default: "", trim: true, maxlength: 300 },
    secondaryCtaText: { type: String, default: "", trim: true, maxlength: 80 },
    secondaryCtaHref: { type: String, default: "", trim: true, maxlength: 300 },
    selectedProductIds: {
      type: [Schema.Types.ObjectId],
      ref: "Product",
      default: [],
    },
    selectedCategoryIds: {
      type: [Schema.Types.ObjectId],
      ref: "Category",
      default: [],
    },
    selectedCollectionIds: {
      type: [Schema.Types.ObjectId],
      ref: "Collection",
      default: [],
    },
    selectedArticleIds: {
      type: [Schema.Types.ObjectId],
      ref: "Article",
      default: [],
    },
  },
  { _id: false }
);

const SiteSettingsSchema = new Schema<ISiteSettings>(
  {
    key: {
      type: String,
      required: true,
      unique: true,
      default: "default",
    },
    siteName: {
      type: String,
      default: "Nook & Note",
      trim: true,
      maxlength: 100,
    },
    siteTagline: {
      type: String,
      default: "Useful, aesthetic, and affordable everyday finds.",
      trim: true,
      maxlength: 200,
    },
    siteDescription: {
      type: String,
      default:
        "Thoughtfully curated recommendations for your desk, home organization, study space, and daily lifestyle.",
      trim: true,
      maxlength: 600,
    },
    logoId: { type: Schema.Types.ObjectId, ref: "Media", default: null },
    faviconId: { type: Schema.Types.ObjectId, ref: "Media", default: null },
    contactEmail: {
      type: String,
      default: "hello@example.com",
      trim: true,
      maxlength: 160,
    },
    copyrightText: {
      type: String,
      default: "© {year} Nook & Note. Curated product discovery.",
      trim: true,
      maxlength: 200,
    },
    socialLinks: {
      pinterest: { type: String, default: "", trim: true },
      instagram: { type: String, default: "", trim: true },
      youtube: { type: String, default: "", trim: true },
      x: { type: String, default: "", trim: true },
    },
    homepageSections: {
      type: [HomepageSectionSchema],
      default: [],
    },
    navigationSettings: {
      visibleCategoryIds: {
        type: [Schema.Types.ObjectId],
        ref: "Category",
        default: [],
      },
      footerLinks: {
        type: [
          {
            label: { type: String, trim: true, maxlength: 60 },
            href: { type: String, trim: true, maxlength: 200 },
          },
        ],
        default: [],
      },
    },
    seoDefaults: {
      title: {
        type: String,
        default: "Nook & Note — Useful, Aesthetic & Affordable Everyday Finds",
        trim: true,
        maxlength: 160,
      },
      description: {
        type: String,
        default:
          "Discover thoughtfully curated desk essentials, home organization tools, study gear, and honest buying guides.",
        trim: true,
        maxlength: 320,
      },
      socialImageId: {
        type: Schema.Types.ObjectId,
        ref: "Media",
        default: null,
      },
      canonicalBaseUrl: {
        type: String,
        default: "http://localhost:3000",
        trim: true,
      },
    },
    legalContent: {
      about: { type: String, default: "" },
      contact: { type: String, default: "" },
      privacyPolicy: { type: String, default: "" },
      termsAndConditions: { type: String, default: "" },
      affiliateDisclosure: { type: String, default: "" },
      methodology: { type: String, default: "" },
    },
    legalReviewedAt: { type: Date, default: null },
    affiliateSettings: {
      affiliateEnabled: { type: Boolean, default: false },
      amazonProgramStatus: {
        type: String,
        enum: AMAZON_PROGRAM_STATUSES,
        default: "NOT_ENROLLED",
      },
      disclosureShort: {
        type: String,
        default:
          "We are not yet enrolled in the Amazon Associates programme. If our application is accepted and approved, eligible links may earn a commission at no extra cost to you.",
        trim: true,
      },
      ctaLabel: {
        type: String,
        default: "View on Amazon",
        trim: true,
        maxlength: 60,
      },
    },
    analyticsSettings: {
      analyticsEnabled: { type: Boolean, default: false },
      gaMeasurementId: { type: String, default: "", trim: true, maxlength: 40 },
      firstPartyCountersEnabled: { type: Boolean, default: true },
    },
    featureFlags: {
      showTrendingSection: { type: Boolean, default: true },
      showTrustSection: { type: Boolean, default: true },
      showBuyingGuides: { type: Boolean, default: true },
    },
    version: { type: Number, default: 1, required: true },
    updatedBy: { type: Schema.Types.ObjectId, ref: "User", default: null },
  },
  { timestamps: true }
);

export const SiteSettingsModel: Model<ISiteSettings> =
  mongoose.models.SiteSettings ||
  mongoose.model<ISiteSettings>("SiteSettings", SiteSettingsSchema);

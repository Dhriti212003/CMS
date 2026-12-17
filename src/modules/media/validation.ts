import { z } from "zod";
import {
  ASSET_TYPES,
  COMMERCIAL_USE_STATUSES,
  MEDIA_LICENSE_TYPES,
  MEDIA_VERIFICATION_STATUSES,
} from "@/config/constants";

const optionalHttpUrl = z
  .string()
  .trim()
  .max(1000)
  .refine(
    (value) => value === "" || /^https?:\/\/[^\s]+$/i.test(value),
    "Enter a valid http(s) URL or leave blank."
  );

const mediaRightsFields = {
  title: z.string().trim().max(200).optional(),
  source: z.string().trim().max(300).optional(),
  sourceUrl: optionalHttpUrl.optional(),
  creator: z.string().trim().max(200).optional(),
  licenseType: z.enum(MEDIA_LICENSE_TYPES).optional(),
  licenseUrl: optionalHttpUrl.optional(),
  licenseInformation: z.string().trim().max(500).optional(),
  attributionRequirements: z.string().trim().max(1000).optional(),
  commercialUse: z.enum(COMMERCIAL_USE_STATUSES).optional(),
  assetType: z.enum(ASSET_TYPES).optional(),
};

export const updateMediaSchema = z.object({
  altText: z.string().trim().max(300).optional(),
  ...mediaRightsFields,
});

export type UpdateMediaInput = z.infer<typeof updateMediaSchema>;

export const uploadMediaMetadataSchema = z.object({
  altText: z.string().trim().max(300).default(""),
  title: z.string().trim().max(200).default(""),
  source: z.string().trim().max(300).default(""),
  sourceUrl: optionalHttpUrl.default(""),
  creator: z.string().trim().max(200).default(""),
  licenseType: z.enum(MEDIA_LICENSE_TYPES).default("UNKNOWN"),
  licenseUrl: optionalHttpUrl.default(""),
  licenseInformation: z.string().trim().max(500).default(""),
  attributionRequirements: z.string().trim().max(1000).default(""),
  commercialUse: z.enum(COMMERCIAL_USE_STATUSES).default("UNKNOWN"),
  assetType: z.enum(ASSET_TYPES).default("ORIGINAL_PHOTOGRAPHY"),
});

export type UploadMediaMetadataInput = z.infer<typeof uploadMediaMetadataSchema>;

export const verifyMediaSchema = z.object({
  status: z.enum(MEDIA_VERIFICATION_STATUSES),
  verificationNotes: z.string().trim().max(1000).optional(),
});

export type VerifyMediaInput = z.infer<typeof verifyMediaSchema>;

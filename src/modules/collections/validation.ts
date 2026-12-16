import { z } from "zod";
import { CONTENT_STATUSES } from "@/config/constants";

const objectIdString = z
  .string()
  .trim()
  .regex(/^[0-9a-fA-F]{24}$/, "Invalid ID format.");

const optionalObjectId = z
  .string()
  .trim()
  .refine((v) => v === "" || /^[0-9a-fA-F]{24}$/.test(v), "Invalid ID format.")
  .optional()
  .nullable();

export const collectionPayloadSchema = z.object({
  title: z
    .string()
    .trim()
    .min(2, "Collection title must be at least 2 characters.")
    .max(160),
  slug: z
    .string()
    .trim()
    .min(2)
    .max(140)
    .regex(/^[a-z0-9-]+$/, "Slug may only contain lowercase letters, numbers, and hyphens.")
    .optional(),
  description: z.string().trim().max(2000).default(""),
  coverImageId: optionalObjectId,
  productIds: z.array(objectIdString).max(100).default([]),
  featured: z.boolean().default(false),
  displayOrder: z.coerce.number().int().min(0).max(9999).default(0),
  status: z.enum(CONTENT_STATUSES).optional(),
  seo: z
    .object({
      title: z.string().trim().max(160).default(""),
      description: z.string().trim().max(320).default(""),
    })
    .default({ title: "", description: "" }),
  version: z.number().int().min(1).optional(),
});

export type CollectionPayloadInput = z.infer<typeof collectionPayloadSchema>;

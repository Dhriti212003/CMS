import { z } from "zod";

export const updateMediaSchema = z.object({
  altText: z.string().trim().max(300).optional(),
  source: z.string().trim().max(300).optional(),
  licenseInformation: z.string().trim().max(500).optional(),
});

export type UpdateMediaInput = z.infer<typeof updateMediaSchema>;

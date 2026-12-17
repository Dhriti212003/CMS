import mongoose from "mongoose";
import { z } from "zod";
import { connectDB } from "@/lib/db";
import { NotFoundError, ValidationError } from "@/lib/errors";
import { revalidatePublicProducts } from "@/lib/cache";
import { isValidAmazonAffiliateUrl, isValidObjectId } from "@/lib/utils";
import type { AuthenticatedAdmin } from "@/lib/authorization";
import { logActivity } from "@/modules/activity/service";
import { ProductModel } from "@/modules/products/model";
import { getOrCreateSiteSettings } from "@/modules/settings/service";

export const updateProductAffiliateSchema = z.object({
  url: z
    .string()
    .trim()
    .max(1000)
    .refine((v) => v === "" || isValidAmazonAffiliateUrl(v), {
      message:
        "Affiliate URL must be a valid HTTPS Amazon URL (e.g. https://www.amazon.in/... or https://amzn.to/...).",
    }),
  isActive: z.boolean(),
});

export async function getAffiliateOverview() {
  await connectDB();
  const [settings, products] = await Promise.all([
    getOrCreateSiteSettings(),
    ProductModel.find({ status: { $ne: "ARCHIVED" } })
      .select("name slug status affiliate updatedAt")
      .sort({ updatedAt: -1 })
      .lean(),
  ]);

  const totalProducts = products.length;
  const withLinks = products.filter((p) => Boolean(p.affiliate?.url)).length;
  const withoutLinks = totalProducts - withLinks;
  const activeLinks = products.filter(
    (p) => Boolean(p.affiliate?.url) && Boolean(p.affiliate?.isActive)
  ).length;
  const inactiveLinks = withLinks - activeLinks;

  return {
    settings: settings.affiliateSettings,
    summary: {
      totalProducts,
      withLinks,
      withoutLinks,
      activeLinks,
      inactiveLinks,
    },
    products: products.map((p) => ({
      _id: p._id.toString(),
      name: p.name,
      slug: p.slug,
      status: p.status,
      affiliateUrl: p.affiliate?.url ?? "",
      isActive: Boolean(p.affiliate?.isActive),
      affiliateUpdatedAt: p.affiliate?.updatedAt
        ? new Date(p.affiliate.updatedAt).toISOString()
        : null,
    })),
  };
}

export async function updateProductAffiliateLink(
  productId: string,
  input: z.infer<typeof updateProductAffiliateSchema>,
  actor: AuthenticatedAdmin
) {
  if (!isValidObjectId(productId)) {
    throw new NotFoundError("Product not found.");
  }
  await connectDB();
  const doc = await ProductModel.findById(productId);
  if (!doc) {
    throw new NotFoundError("Product not found.");
  }

  const trimmed = input.url.trim();
  if (trimmed && !isValidAmazonAffiliateUrl(trimmed)) {
    throw new ValidationError("Invalid Amazon affiliate URL.");
  }
  if (trimmed && input.isActive) {
    const settings = await getOrCreateSiteSettings();
    if (settings.affiliateSettings.amazonProgramStatus !== "ENROLLED") {
      throw new ValidationError(
        "Affiliate links cannot be activated until the Amazon Associates programme status is set to enrolled/approved."
      );
    }
  }

  doc.affiliate = {
    url: trimmed,
    isActive: Boolean(trimmed && input.isActive),
    updatedAt: new Date(),
  };
  doc.updatedBy = new mongoose.Types.ObjectId(actor.id);
  doc.version += 1;
  await doc.save();

  await logActivity({
    userId: actor.id,
    actorName: actor.name,
    action: trimmed ? "UPDATE_AFFILIATE_LINK" : "REMOVE_AFFILIATE_LINK",
    resourceType: "AFFILIATE",
    resourceId: productId,
    description: `${actor.name} ${trimmed ? "updated" : "cleared"} affiliate link for "${doc.name}".`,
  });

  revalidatePublicProducts(doc.slug);
  return {
    _id: doc._id.toString(),
    affiliateUrl: doc.affiliate.url,
    isActive: doc.affiliate.isActive,
    affiliateUpdatedAt: doc.affiliate.updatedAt?.toISOString() ?? null,
  };
}

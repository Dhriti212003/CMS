import mongoose from "mongoose";
import type { HomepageSectionType } from "@/config/constants";
import { connectDB } from "@/lib/db";
import { ConflictError } from "@/lib/errors";
import { revalidatePublicSettings } from "@/lib/cache";
import { sanitizeArticleHtml } from "@/lib/sanitize";
import type { AuthenticatedAdmin } from "@/lib/authorization";
import { logActivity } from "@/modules/activity/service";
import { listActiveCategories, type SerializedCategory } from "@/modules/categories/service";
import { listPublicCollections, type SerializedCollection } from "@/modules/collections/service";
import { listPublicArticles, type SerializedArticle } from "@/modules/articles/service";
import { listPublicProducts, getPublicProductBySlug, type SerializedProduct } from "@/modules/products/service";
import { ProductModel } from "@/modules/products/model";
import { CategoryModel } from "@/modules/categories/model";
import { CollectionModel } from "@/modules/collections/model";
import { ArticleModel } from "@/modules/articles/model";
import { assertMediaPublishable } from "@/modules/media/service";
import { getDefaultHomepageSections, getDefaultLegalContent } from "./defaults";
import { SiteSettingsModel, type ISiteSettings } from "./model";
import type {
  UpdateAffiliateSettingsInput,
  UpdateAnalyticsSettingsInput,
  UpdateHomepageInput,
  UpdateSettingsInput,
} from "./validation";

export interface SerializedHomepageSection {
  id: string;
  type: HomepageSectionType;
  heading: string;
  description: string;
  enabled: boolean;
  displayOrder: number;
  imageId: string | null;
  imageUrl: string | null;
  ctaText: string;
  ctaHref: string;
  secondaryCtaText: string;
  secondaryCtaHref: string;
  selectedProductIds: string[];
  selectedCategoryIds: string[];
  selectedCollectionIds: string[];
  selectedArticleIds: string[];
}

export interface SerializedSiteSettings {
  _id: string;
  siteName: string;
  siteTagline: string;
  siteDescription: string;
  logoId: string | null;
  logoUrl: string | null;
  faviconId: string | null;
  faviconUrl: string | null;
  contactEmail: string;
  copyrightText: string;
  socialLinks: {
    pinterest: string;
    instagram: string;
    youtube: string;
    x: string;
  };
  homepageSections: SerializedHomepageSection[];
  navigationSettings: {
    visibleCategoryIds: string[];
    footerLinks: Array<{ label: string; href: string }>;
  };
  seoDefaults: {
    title: string;
    description: string;
    socialImageId: string | null;
    socialImageUrl: string | null;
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
  legalReviewedAt: string | null;
  affiliateSettings: {
    affiliateEnabled: boolean;
    amazonProgramStatus: "NOT_ENROLLED" | "APPLIED" | "ENROLLED";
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
  updatedAt: string;
}

function serializeSettings(doc: ISiteSettings): SerializedSiteSettings {
  const logoId = doc.logoId ? doc.logoId.toString() : null;
  const faviconId = doc.faviconId ? doc.faviconId.toString() : null;
  const socialImgId = doc.seoDefaults?.socialImageId
    ? doc.seoDefaults.socialImageId.toString()
    : null;

  return {
    _id: doc._id.toString(),
    siteName: doc.siteName,
    siteTagline: doc.siteTagline,
    siteDescription: doc.siteDescription,
    logoId,
    logoUrl: logoId ? `/api/media/${logoId}` : null,
    faviconId,
    faviconUrl: faviconId ? `/api/media/${faviconId}` : null,
    contactEmail: doc.contactEmail,
    copyrightText: doc.copyrightText,
    socialLinks: {
      pinterest: doc.socialLinks?.pinterest ?? "",
      instagram: doc.socialLinks?.instagram ?? "",
      youtube: doc.socialLinks?.youtube ?? "",
      x: doc.socialLinks?.x ?? "",
    },
    homepageSections: (doc.homepageSections || [])
      .map((s) => {
        const imgId = s.imageId ? s.imageId.toString() : null;
        return {
          id: s.id,
          type: s.type,
          heading: s.heading ?? "",
          description: s.description ?? "",
          enabled: Boolean(s.enabled),
          displayOrder: s.displayOrder ?? 0,
          imageId: imgId,
          imageUrl: imgId ? `/api/media/${imgId}` : null,
          ctaText: s.ctaText ?? "",
          ctaHref: s.ctaHref ?? "",
          secondaryCtaText: s.secondaryCtaText ?? "",
          secondaryCtaHref: s.secondaryCtaHref ?? "",
          selectedProductIds: (s.selectedProductIds || []).map((id) =>
            id.toString()
          ),
          selectedCategoryIds: (s.selectedCategoryIds || []).map((id) =>
            id.toString()
          ),
          selectedCollectionIds: (s.selectedCollectionIds || []).map((id) =>
            id.toString()
          ),
          selectedArticleIds: (s.selectedArticleIds || []).map((id) =>
            id.toString()
          ),
        };
      })
      .sort((a, b) => a.displayOrder - b.displayOrder),
    navigationSettings: {
      visibleCategoryIds: (doc.navigationSettings?.visibleCategoryIds || []).map(
        (id) => id.toString()
      ),
      footerLinks: (doc.navigationSettings?.footerLinks || []).map((l) => ({
        label: l.label,
        href: l.href,
      })),
    },
    seoDefaults: {
      title: doc.seoDefaults?.title ?? "",
      description: doc.seoDefaults?.description ?? "",
      socialImageId: socialImgId,
      socialImageUrl: socialImgId ? `/api/media/${socialImgId}` : null,
      canonicalBaseUrl:
        doc.seoDefaults?.canonicalBaseUrl ?? "http://localhost:3000",
    },
    legalContent: {
      about: doc.legalContent?.about ?? "",
      contact: doc.legalContent?.contact ?? "",
      privacyPolicy: doc.legalContent?.privacyPolicy ?? "",
      termsAndConditions: doc.legalContent?.termsAndConditions ?? "",
      affiliateDisclosure: doc.legalContent?.affiliateDisclosure ?? "",
      methodology: doc.legalContent?.methodology ?? "",
    },
    legalReviewedAt: doc.legalReviewedAt
      ? new Date(doc.legalReviewedAt).toISOString()
      : null,
    affiliateSettings: {
      affiliateEnabled: Boolean(doc.affiliateSettings?.affiliateEnabled),
      amazonProgramStatus:
        doc.affiliateSettings?.amazonProgramStatus ?? "NOT_ENROLLED",
      disclosureShort: doc.affiliateSettings?.disclosureShort ?? "",
      ctaLabel: doc.affiliateSettings?.ctaLabel ?? "View on Amazon",
    },
    analyticsSettings: {
      analyticsEnabled: Boolean(doc.analyticsSettings?.analyticsEnabled),
      gaMeasurementId: doc.analyticsSettings?.gaMeasurementId ?? "",
      firstPartyCountersEnabled: Boolean(
        doc.analyticsSettings?.firstPartyCountersEnabled ?? true
      ),
    },
    featureFlags: {
      showTrendingSection: Boolean(doc.featureFlags?.showTrendingSection ?? true),
      showTrustSection: Boolean(doc.featureFlags?.showTrustSection ?? true),
      showBuyingGuides: Boolean(doc.featureFlags?.showBuyingGuides ?? true),
    },
    version: doc.version ?? 1,
    updatedAt: new Date(doc.updatedAt).toISOString(),
  };
}

export async function getOrCreateSiteSettings(): Promise<SerializedSiteSettings> {
  await connectDB();
  let doc = await SiteSettingsModel.findOne({ key: "default" });
  if (!doc) {
    doc = await SiteSettingsModel.create({
      key: "default",
      homepageSections: getDefaultHomepageSections(),
      legalContent: getDefaultLegalContent(),
      affiliateSettings: {
        affiliateEnabled: false,
        amazonProgramStatus: "NOT_ENROLLED",
        disclosureShort:
          "We are not yet enrolled in the Amazon Associates programme. If our application is accepted and approved, eligible links may earn a commission at no extra cost to you.",
        ctaLabel: "View on Amazon",
      },
      analyticsSettings: {
        analyticsEnabled: false,
        gaMeasurementId: process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID ?? "",
        firstPartyCountersEnabled: true,
      },
      navigationSettings: {
        visibleCategoryIds: [],
        footerLinks: [
          { label: "All Finds", href: "/products" },
          { label: "Categories", href: "/categories" },
          { label: "Collections", href: "/collections" },
          { label: "Buying Guides", href: "/blog" },
        ],
      },
    });
  } else if (!doc.homepageSections || doc.homepageSections.length === 0) {
    doc.homepageSections = getDefaultHomepageSections() as unknown as ISiteSettings["homepageSections"];
    await doc.save();
  }
  return serializeSettings(doc);
}

export async function getPublicSiteSettings() {
  const settings = await getOrCreateSiteSettings();
  const activeNavCategories = await listActiveCategories({
    navigationOnly: true,
  });

  // Order navigation categories according to navigationSettings.visibleCategoryIds if specified
  let orderedNavCategories = activeNavCategories;
  if (settings.navigationSettings.visibleCategoryIds.length > 0) {
    const orderMap = new Map(
      settings.navigationSettings.visibleCategoryIds.map((id, idx) => [id, idx])
    );
    orderedNavCategories = activeNavCategories
      .filter((c) => orderMap.has(c._id))
      .sort((a, b) => (orderMap.get(a._id) ?? 999) - (orderMap.get(b._id) ?? 999));
    // Fallback if all configured IDs were disabled
    if (orderedNavCategories.length === 0) {
      orderedNavCategories = activeNavCategories;
    }
  }

  return {
    settings,
    navCategories: orderedNavCategories,
  };
}

export async function updateSiteSettings(
  input: UpdateSettingsInput,
  actor: AuthenticatedAdmin
): Promise<SerializedSiteSettings> {
  await connectDB();
  await getOrCreateSiteSettings();
  const doc = await SiteSettingsModel.findOne({ key: "default" });
  if (!doc) throw new Error("Site settings singleton missing.");

  if (input.version !== undefined && doc.version !== input.version) {
    throw new ConflictError(
      "Website settings were updated by another administrator. Reload before saving."
    );
  }
  await assertMediaPublishable(
    [input.logoId, input.faviconId, input.seoDefaults.socialImageId],
    "Website settings"
  );

  doc.siteName = input.siteName;
  doc.siteTagline = input.siteTagline;
  doc.siteDescription = input.siteDescription;
  doc.logoId = input.logoId ? new mongoose.Types.ObjectId(input.logoId) : null;
  doc.faviconId = input.faviconId
    ? new mongoose.Types.ObjectId(input.faviconId)
    : null;
  doc.contactEmail = input.contactEmail;
  doc.copyrightText = input.copyrightText;
  doc.socialLinks = input.socialLinks;
  doc.navigationSettings = {
    visibleCategoryIds: input.navigationSettings.visibleCategoryIds.map(
      (id) => new mongoose.Types.ObjectId(id)
    ),
    footerLinks: input.navigationSettings.footerLinks,
  };
  doc.seoDefaults = {
    title: input.seoDefaults.title,
    description: input.seoDefaults.description,
    socialImageId: input.seoDefaults.socialImageId
      ? new mongoose.Types.ObjectId(input.seoDefaults.socialImageId)
      : null,
    canonicalBaseUrl: input.seoDefaults.canonicalBaseUrl,
  };
  doc.legalContent = {
    about: sanitizeArticleHtml(input.legalContent.about),
    contact: sanitizeArticleHtml(input.legalContent.contact),
    privacyPolicy: sanitizeArticleHtml(input.legalContent.privacyPolicy),
    termsAndConditions: sanitizeArticleHtml(input.legalContent.termsAndConditions),
    affiliateDisclosure: sanitizeArticleHtml(
      input.legalContent.affiliateDisclosure
    ),
    methodology: sanitizeArticleHtml(input.legalContent.methodology),
  };
  doc.legalReviewedAt =
    input.legalReviewedAt && input.legalReviewedAt.trim()
      ? new Date(input.legalReviewedAt)
      : null;
  doc.featureFlags = input.featureFlags;
  doc.updatedBy = new mongoose.Types.ObjectId(actor.id);
  doc.version += 1;

  await doc.save();

  await logActivity({
    userId: actor.id,
    actorName: actor.name,
    action: "UPDATE_SITE_SETTINGS",
    resourceType: "SETTINGS",
    resourceId: doc._id.toString(),
    description: `${actor.name} updated general website settings.`,
  });

  revalidatePublicSettings();
  return serializeSettings(doc);
}

export async function updateHomepageSections(
  input: UpdateHomepageInput,
  actor: AuthenticatedAdmin
): Promise<SerializedSiteSettings> {
  await connectDB();
  await getOrCreateSiteSettings();
  const doc = await SiteSettingsModel.findOne({ key: "default" });
  if (!doc) throw new Error("Site settings singleton missing.");

  if (input.version !== undefined && doc.version !== input.version) {
    throw new ConflictError(
      "Homepage configuration was modified by another administrator. Reload before saving."
    );
  }
  await assertMediaPublishable(
    input.homepageSections.map((s) => s.imageId),
    "Homepage settings"
  );

  doc.homepageSections = input.homepageSections.map((s, idx) => ({
    id: s.id,
    type: s.type,
    heading: s.heading,
    description: s.description,
    enabled: s.enabled,
    displayOrder: s.displayOrder ?? idx,
    imageId: s.imageId ? new mongoose.Types.ObjectId(s.imageId) : null,
    ctaText: s.ctaText,
    ctaHref: s.ctaHref,
    secondaryCtaText: s.secondaryCtaText,
    secondaryCtaHref: s.secondaryCtaHref,
    selectedProductIds: s.selectedProductIds.map(
      (id) => new mongoose.Types.ObjectId(id)
    ),
    selectedCategoryIds: s.selectedCategoryIds.map(
      (id) => new mongoose.Types.ObjectId(id)
    ),
    selectedCollectionIds: s.selectedCollectionIds.map(
      (id) => new mongoose.Types.ObjectId(id)
    ),
    selectedArticleIds: s.selectedArticleIds.map(
      (id) => new mongoose.Types.ObjectId(id)
    ),
  }));
  doc.updatedBy = new mongoose.Types.ObjectId(actor.id);
  doc.version += 1;

  await doc.save();

  await logActivity({
    userId: actor.id,
    actorName: actor.name,
    action: "UPDATE_HOMEPAGE",
    resourceType: "HOMEPAGE",
    resourceId: doc._id.toString(),
    description: `${actor.name} updated homepage section order and content.`,
  });

  revalidatePublicSettings();
  return serializeSettings(doc);
}

export async function updateAffiliateSettings(
  input: UpdateAffiliateSettingsInput,
  actor: AuthenticatedAdmin
): Promise<SerializedSiteSettings> {
  await connectDB();
  await getOrCreateSiteSettings();
  const doc = await SiteSettingsModel.findOne({ key: "default" });
  if (!doc) throw new Error("Site settings singleton missing.");

  doc.affiliateSettings = {
    affiliateEnabled:
      input.amazonProgramStatus === "ENROLLED" && input.affiliateEnabled,
    amazonProgramStatus: input.amazonProgramStatus,
    disclosureShort: input.disclosureShort,
    ctaLabel: input.ctaLabel,
  };
  doc.updatedBy = new mongoose.Types.ObjectId(actor.id);
  doc.version += 1;
  await doc.save();

  await logActivity({
    userId: actor.id,
    actorName: actor.name,
    action: "UPDATE_AFFILIATE_SETTINGS",
    resourceType: "AFFILIATE",
    resourceId: doc._id.toString(),
    description: `${actor.name} set global affiliateEnabled=${input.affiliateEnabled}.`,
  });

  revalidatePublicSettings();
  return serializeSettings(doc);
}

export async function updateAnalyticsSettings(
  input: UpdateAnalyticsSettingsInput,
  actor: AuthenticatedAdmin
): Promise<SerializedSiteSettings> {
  await connectDB();
  await getOrCreateSiteSettings();
  const doc = await SiteSettingsModel.findOne({ key: "default" });
  if (!doc) throw new Error("Site settings singleton missing.");

  doc.analyticsSettings = {
    analyticsEnabled: input.analyticsEnabled,
    gaMeasurementId: input.gaMeasurementId.trim(),
    firstPartyCountersEnabled: input.firstPartyCountersEnabled,
  };
  doc.updatedBy = new mongoose.Types.ObjectId(actor.id);
  doc.version += 1;
  await doc.save();

  await logActivity({
    userId: actor.id,
    actorName: actor.name,
    action: "UPDATE_ANALYTICS_SETTINGS",
    resourceType: "SETTINGS",
    resourceId: doc._id.toString(),
    description: `${actor.name} updated analytics configuration.`,
  });

  revalidatePublicSettings();
  return serializeSettings(doc);
}

export interface ResolvedHomepageSection {
  config: SerializedHomepageSection;
  products?: SerializedProduct[];
  categories?: SerializedCategory[];
  collections?: SerializedCollection[];
  articles?: SerializedArticle[];
}

export async function getHomepagePublicData(): Promise<{
  settings: SerializedSiteSettings;
  sections: ResolvedHomepageSection[];
}> {
  const settings = await getOrCreateSiteSettings();
  const enabledSections = settings.homepageSections.filter((s) => {
    if (!s.enabled) return false;
    if (
      s.type === "TRENDING_PRODUCTS" &&
      !settings.featureFlags.showTrendingSection
    ) {
      return false;
    }
    if (s.type === "TRUST_SECTION" && !settings.featureFlags.showTrustSection) {
      return false;
    }
    if (s.type === "BUYING_GUIDES" && !settings.featureFlags.showBuyingGuides) {
      return false;
    }
    return true;
  });

  const sections: ResolvedHomepageSection[] = await Promise.all(
    enabledSections.map(async (sec) => {
      switch (sec.type) {
        case "FEATURED_CATEGORIES": {
          const allActive = await listActiveCategories();
          let cats =
            sec.selectedCategoryIds.length > 0
              ? sec.selectedCategoryIds
                  .map((id) => allActive.find((c) => c._id === id))
                  .filter((c): c is SerializedCategory => Boolean(c))
              : allActive.filter((c) => c.featured);
          if (cats.length === 0) cats = allActive.slice(0, 8);
          return { config: sec, categories: cats };
        }
        case "FEATURED_COLLECTIONS": {
          const { items } = await listPublicCollections({ pageSize: 12 });
          let cols =
            sec.selectedCollectionIds.length > 0
              ? sec.selectedCollectionIds
                  .map((id) => items.find((c) => c._id === id))
                  .filter((c): c is SerializedCollection => Boolean(c))
              : items.filter((c) => c.featured);
          if (cols.length === 0) cols = items.slice(0, 6);
          return { config: sec, collections: cols };
        }
        case "FEATURED_PRODUCTS": {
          if (sec.selectedProductIds.length > 0) {
            const slugs = await ProductModel.find({
              _id: {
                $in: sec.selectedProductIds.map(
                  (id) => new mongoose.Types.ObjectId(id)
                ),
              },
              status: "PUBLISHED",
            })
              .select("slug")
              .lean();
            const mapById = new Map(
              slugs.map((s) => [s._id.toString(), s.slug])
            );
            const prods = await Promise.all(
              sec.selectedProductIds
                .map((id) => mapById.get(id))
                .filter((s): s is string => Boolean(s))
                .map((slug) => getPublicProductBySlug(slug))
            );
            return {
              config: sec,
              products: prods.filter((p): p is SerializedProduct => p !== null),
            };
          }
          const { items } = await listPublicProducts({
            featuredOnly: true,
            pageSize: 8,
          });
          return { config: sec, products: items };
        }
        case "LATEST_PRODUCTS": {
          const { items } = await listPublicProducts({
            sort: "newest",
            pageSize: 8,
          });
          return { config: sec, products: items };
        }
        case "TRENDING_PRODUCTS": {
          if (sec.selectedProductIds.length > 0) {
            const slugs = await ProductModel.find({
              _id: {
                $in: sec.selectedProductIds.map(
                  (id) => new mongoose.Types.ObjectId(id)
                ),
              },
              status: "PUBLISHED",
            })
              .select("slug")
              .lean();
            const mapById = new Map(
              slugs.map((s) => [s._id.toString(), s.slug])
            );
            const prods = await Promise.all(
              sec.selectedProductIds
                .map((id) => mapById.get(id))
                .filter((s): s is string => Boolean(s))
                .map((slug) => getPublicProductBySlug(slug))
            );
            return {
              config: sec,
              products: prods.filter((p): p is SerializedProduct => p !== null),
            };
          }
          const { items } = await listPublicProducts({
            trendingOnly: true,
            pageSize: 8,
          });
          return { config: sec, products: items };
        }
        case "BUYING_GUIDES": {
          if (sec.selectedArticleIds.length > 0) {
            const { items } = await listPublicArticles({ pageSize: 20 });
            const selected = sec.selectedArticleIds
              .map((id) => items.find((a) => a._id === id))
              .filter((a): a is SerializedArticle => Boolean(a));
            return { config: sec, articles: selected };
          }
          const { items } = await listPublicArticles({ pageSize: 6 });
          return { config: sec, articles: items };
        }
        default:
          return { config: sec };
      }
    })
  );

  return { settings, sections };
}

/**
 * Helper to fetch published entities for admin Homepage/Collection/Article pickers.
 */
export async function getPickerOptions() {
  await connectDB();
  const [products, categories, collections, articles] = await Promise.all([
    ProductModel.find({ status: { $ne: "ARCHIVED" } })
      .select("name slug status")
      .sort({ updatedAt: -1 })
      .limit(200)
      .lean(),
    CategoryModel.find({})
      .select("name slug isActive parentCategoryId")
      .sort({ displayOrder: 1, name: 1 })
      .lean(),
    CollectionModel.find({ status: { $ne: "ARCHIVED" } })
      .select("title slug status")
      .sort({ updatedAt: -1 })
      .limit(100)
      .lean(),
    ArticleModel.find({ status: { $ne: "ARCHIVED" } })
      .select("title slug status")
      .sort({ updatedAt: -1 })
      .limit(100)
      .lean(),
  ]);

  return {
    products: products.map((p) => ({
      id: p._id.toString(),
      label: p.name,
      slug: p.slug,
      status: p.status,
    })),
    categories: categories.map((c) => ({
      id: c._id.toString(),
      label: c.name,
      slug: c.slug,
      isActive: c.isActive,
      parentCategoryId: c.parentCategoryId
        ? c.parentCategoryId.toString()
        : null,
    })),
    collections: collections.map((c) => ({
      id: c._id.toString(),
      label: c.title,
      slug: c.slug,
      status: c.status,
    })),
    articles: articles.map((a) => ({
      id: a._id.toString(),
      label: a.title,
      slug: a.slug,
      status: a.status,
    })),
  };
}

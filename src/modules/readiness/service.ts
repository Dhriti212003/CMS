import mongoose from "mongoose";
import { connectDB } from "@/lib/db";
import { ArticleModel } from "@/modules/articles/model";
import { CategoryModel } from "@/modules/categories/model";
import { CollectionModel } from "@/modules/collections/model";
import { MediaModel } from "@/modules/media/model";
import { ProductModel } from "@/modules/products/model";
import { getProductPublishReadinessIssues } from "@/modules/products/service";
import { getOrCreateSiteSettings } from "@/modules/settings/service";

const SAMPLE_SLUG = /^sample-/i;

export const READINESS_TARGETS = {
  genuineProducts: 30,
  originalGuides: 15,
  genuineCollections: 9,
  focusCategoriesWithPublishedProducts: 3,
} as const;

export const FOCUS_CATEGORY_SLUGS = ["books", "gifts", "home-decor"] as const;

export interface ReadinessCheck {
  id: string;
  label: string;
  passed: boolean;
  detail: string;
  actionHref?: string;
  actionLabel?: string;
}

export interface ReadinessBlocker {
  category: string;
  message: string;
  actionHref?: string;
  actionLabel?: string;
}

export interface ReadinessTarget {
  id: string;
  label: string;
  current: number;
  target: number;
  note: string;
  actionHref: string;
}

export interface AmazonReadinessSnapshot {
  generatedAt: string;
  overallStatus: "NOT_READY" | "PREPARED_FOR_MANUAL_APPLICATION";
  checklist: { passed: number; total: number };
  programStatus: string;
  targets: ReadinessTarget[];
  checks: ReadinessCheck[];
  blockers: ReadinessBlocker[];
  contentCounts: {
    genuinePublishedProducts: number;
    genuineDraftProducts: number;
    publishedGuides: number;
    draftGuides: number;
    publishedCollections: number;
    draftCollections: number;
    focusCategoriesConfigured: number;
    focusCategoriesWithPublishedProducts: number;
    samplePublishedItems: number;
  };
  mediaSummary: {
    total: number;
    verified: number;
    pending: number;
    rejected: number;
    publiclyReferencedUnverified: number;
    amazonProvidedStored: number;
  };
  affiliateSummary: {
    programStatus: string;
    affiliateEnabled: boolean;
    productsWithAffiliateUrl: number;
    activeProductAffiliateLinks: number;
    disclosureShort: string;
  };
  disclaimer: string;
}

function isSampleSlug(slug?: string | null): boolean {
  return Boolean(slug && SAMPLE_SLUG.test(slug));
}

function hasText(value?: string | null, min = 1): boolean {
  return Boolean(value && value.trim().length >= min);
}

function isVerifiedRights(media: {
  verificationStatus?: string;
  commercialUse?: string;
  assetType?: string;
}): boolean {
  return (
    media.verificationStatus === "VERIFIED" &&
    media.commercialUse === "ALLOWED" &&
    media.assetType !== "AMAZON_PROVIDED_CONTENT"
  );
}

function extractMediaIds(html: string): string[] {
  const ids = new Set<string>();
  const regex = /\/api\/media\/([a-fA-F0-9]{24})/g;
  let match: RegExpExecArray | null;
  while ((match = regex.exec(html)) !== null) ids.add(match[1]);
  return Array.from(ids);
}

function extractInternalHrefs(html: string): string[] {
  const hrefs: string[] = [];
  const regex = /href=["'](\/[^"'#\s]*)/gi;
  let match: RegExpExecArray | null;
  while ((match = regex.exec(html)) !== null) {
    hrefs.push(match[1].split("?")[0].split("#")[0]);
  }
  return hrefs;
}

export async function getAmazonReadinessSnapshot(): Promise<AmazonReadinessSnapshot> {
  await connectDB();

  const [
    settings,
    products,
    categories,
    collections,
    articles,
    mediaDocs,
    allProductsForLinks,
    allArticlesForLinks,
    allCategoriesForLinks,
    allCollectionsForLinks,
  ] = await Promise.all([
    getOrCreateSiteSettings(),
    ProductModel.find({}).lean(),
    CategoryModel.find({}).lean(),
    CollectionModel.find({}).lean(),
    ArticleModel.find({}).lean(),
    MediaModel.find({})
      .select("verificationStatus commercialUse assetType")
      .lean(),
    ProductModel.find({}).select("slug status").lean(),
    ArticleModel.find({}).select("slug status").lean(),
    CategoryModel.find({}).select("slug isActive").lean(),
    CollectionModel.find({}).select("slug status").lean(),
  ]);

  const mediaById = new Map(
    mediaDocs.map((m) => [
      m._id.toString(),
      {
        verificationStatus: m.verificationStatus as string | undefined,
        commercialUse: m.commercialUse as string | undefined,
        assetType: m.assetType as string | undefined,
      },
    ])
  );

  const genuineProducts = products.filter((p) => !isSampleSlug(p.slug));
  const genuineCollections = collections.filter((c) => !isSampleSlug(c.slug));
  const genuineArticles = articles.filter((a) => !isSampleSlug(a.slug));

  const publishedGenuineProducts = genuineProducts.filter(
    (p) => p.status === "PUBLISHED"
  );
  const publishedGuides = genuineArticles.filter(
    (a) => a.status === "PUBLISHED"
  );
  const publishedCollections = genuineCollections.filter(
    (c) => c.status === "PUBLISHED"
  );

  const activeCategoryIds = new Set(
    categories
      .filter((c) => c.isActive)
      .map((c) => c._id.toString())
  );
  const publishedGenuineProductsInActiveCategories =
    publishedGenuineProducts.filter((p) =>
      activeCategoryIds.has(p.categoryId.toString())
    );

  const focusCategoryDocs = categories.filter((c) =>
    (FOCUS_CATEGORY_SLUGS as readonly string[]).includes(c.slug)
  );
  const focusCategoriesWithPublishedProducts = focusCategoryDocs.filter((cat) =>
    publishedGenuineProductsInActiveCategories.some(
      (p) =>
        p.categoryId.toString() === cat._id.toString() ||
        p.subcategoryId?.toString() === cat._id.toString()
    )
  );

  const samplePublishedItems =
    products.filter((p) => isSampleSlug(p.slug) && p.status === "PUBLISHED")
      .length +
    articles.filter((a) => isSampleSlug(a.slug) && a.status === "PUBLISHED")
      .length +
    collections.filter(
      (c) => isSampleSlug(c.slug) && c.status === "PUBLISHED"
    ).length +
    categories.filter((c) => isSampleSlug(c.slug) && c.isActive).length;

  const publicMediaRefs = new Map<string, string[]>();
  const addRef = (id: mongoose.Types.ObjectId | string | null | undefined, label: string) => {
    if (!id) return;
    const key = id.toString();
    const list = publicMediaRefs.get(key) ?? [];
    list.push(label);
    publicMediaRefs.set(key, list);
  };

  for (const product of products) {
    if (product.status !== "PUBLISHED") continue;
    addRef(product.mainImageId, `Product: ${product.name}`);
    addRef(product.seo?.socialImageId, `Product SEO: ${product.name}`);
    for (const imgId of product.imageIds ?? []) {
      addRef(imgId, `Product gallery: ${product.name}`);
    }
  }
  for (const category of categories) {
    if (category.isActive) addRef(category.imageId, `Category: ${category.name}`);
  }
  for (const collection of collections) {
    if (collection.status === "PUBLISHED") {
      addRef(collection.coverImageId, `Collection: ${collection.title}`);
    }
  }
  for (const article of articles) {
    if (article.status !== "PUBLISHED") continue;
    addRef(article.featuredImageId, `Article: ${article.title}`);
    for (const id of extractMediaIds(article.content ?? "")) {
      addRef(id, `Article body: ${article.title}`);
    }
  }
  addRef(settings.logoId, "Website logo");
  addRef(settings.faviconId, "Website favicon");
  addRef(settings.seoDefaults?.socialImageId, "Default social image");
  for (const section of settings.homepageSections ?? []) {
    if (section.enabled) addRef(section.imageId, `Homepage: ${section.heading || section.type}`);
  }

  const unverifiedPublicRefs: Array<{ mediaId: string; usage: string[] }> = [];
  for (const [mediaId, usages] of publicMediaRefs.entries()) {
    const media = mediaById.get(mediaId);
    if (!media || !isVerifiedRights(media)) {
      unverifiedPublicRefs.push({ mediaId, usage: usages });
    }
  }

  const productIssueDetails = publishedGenuineProducts
    .map((product) => ({
      name: product.name,
      issues: getProductPublishReadinessIssues({
        name: product.name,
        slug: product.slug,
        productType: product.productType,
        bookDetails: product.bookDetails,
        sourceInformation: product.sourceInformation,
        lastReviewedAt: product.lastReviewedAt,
        shortDescription: product.shortDescription,
        description: product.description,
        recommendationReason: product.recommendationReason,
        features: product.features ?? [],
        pros: product.pros ?? [],
        cons: product.cons ?? [],
        useCases: product.useCases ?? [],
        targetAudience: product.targetAudience ?? [],
        considerations: product.considerations ?? [],
      }),
    }))
    .filter((item) => item.issues.length > 0);

  const missingSeo: string[] = [];
  for (const product of publishedGenuineProducts) {
    if (
      !hasText(product.seo?.title) ||
      !hasText(product.seo?.description)
    ) {
      missingSeo.push(`Product: ${product.name}`);
    }
  }
  for (const article of publishedGuides) {
    if (
      !hasText(article.seo?.title) ||
      !hasText(article.seo?.description)
    ) {
      missingSeo.push(`Guide: ${article.title}`);
    }
  }
  for (const collection of publishedCollections) {
    if (
      !hasText(collection.seo?.title) ||
      !hasText(collection.seo?.description)
    ) {
      missingSeo.push(`Collection: ${collection.title}`);
    }
  }

  const legalFields = settings.legalContent;
  const requiredLegal: Array<[string, string, string]> = [
    ["about", "About page", legalFields.about],
    ["contact", "Contact page", legalFields.contact],
    ["privacyPolicy", "Privacy Policy", legalFields.privacyPolicy],
    ["termsAndConditions", "Terms & Conditions", legalFields.termsAndConditions],
    ["affiliateDisclosure", "Affiliate Disclosure", legalFields.affiliateDisclosure],
    ["methodology", "Editorial Methodology", legalFields.methodology],
  ];
  const missingLegal = requiredLegal
    .filter(([, , html]) => !hasText(html, 40))
    .map(([, label]) => label);

  const placeholderLegal = requiredLegal
    .filter(([, , html]) =>
      /customize this|must review|before public launch|before launching publicly/i.test(
        html
      )
    )
    .map(([, label]) => label);

  const contactEmailLooksReal =
    hasText(settings.contactEmail) &&
    !/@(example\.(com|org|net)|test\.local)$/i.test(settings.contactEmail) &&
    !/yourdomain|placeholder/i.test(settings.contactEmail);

  const canonicalBaseIsLocal =
    !hasText(settings.seoDefaults.canonicalBaseUrl) ||
    /^https?:\/\/(localhost|127\.0\.0\.1)(:|\/|$)/i.test(
      settings.seoDefaults.canonicalBaseUrl
    );

  const amazonStatus = settings.affiliateSettings.amazonProgramStatus;
  const isEnrolled = amazonStatus === "ENROLLED";
  const productsWithAffiliateUrl = products.filter((p) =>
    Boolean(p.affiliate?.url)
  ).length;
  const activeProductAffiliateLinks = products.filter(
    (p) => Boolean(p.affiliate?.url) && Boolean(p.affiliate?.isActive)
  ).length;
  const prematureActivation =
    !isEnrolled &&
    (settings.affiliateSettings.affiliateEnabled ||
      activeProductAffiliateLinks > 0);
  const hasEnrolledClaim =
    /as an amazon associate\s+i earn from qualifying purchases/i.test(
      settings.affiliateSettings.disclosureShort
    ) ||
    /as an amazon associate\s+i earn from qualifying purchases/i.test(
      legalFields.affiliateDisclosure
    );
  const disclosureTruthful = isEnrolled || !hasEnrolledClaim;

  const knownInternalPaths = new Set<string>([
    "/",
    "/products",
    "/categories",
    "/collections",
    "/blog",
    "/search",
    "/about",
    "/contact",
    "/privacy-policy",
    "/terms-and-conditions",
    "/affiliate-disclosure",
    "/methodology",
  ]);
  for (const p of allProductsForLinks) {
    if (p.status === "PUBLISHED") knownInternalPaths.add(`/products/${p.slug}`);
  }
  for (const c of allCategoriesForLinks) {
    if (c.isActive) knownInternalPaths.add(`/categories/${c.slug}`);
  }
  for (const c of allCollectionsForLinks) {
    if (c.status === "PUBLISHED") knownInternalPaths.add(`/collections/${c.slug}`);
  }
  for (const a of allArticlesForLinks) {
    if (a.status === "PUBLISHED") knownInternalPaths.add(`/blog/${a.slug}`);
  }

  const brokenInternalLinks: Array<{ source: string; href: string }> = [];
  for (const article of articles) {
    if (article.status !== "PUBLISHED") continue;
    for (const href of extractInternalHrefs(article.content ?? "")) {
      if (!knownInternalPaths.has(href)) {
        brokenInternalLinks.push({ source: `Guide: ${article.title}`, href });
      }
    }
  }
  for (const link of settings.navigationSettings.footerLinks ?? []) {
    if (link.href.startsWith("/")) {
      const href = link.href.split("?")[0].split("#")[0];
      if (!knownInternalPaths.has(href)) {
        brokenInternalLinks.push({ source: "Footer link", href: link.href });
      }
    }
  }
  for (const [label, html] of requiredLegal) {
    for (const href of extractInternalHrefs(html)) {
      if (!knownInternalPaths.has(href)) {
        brokenInternalLinks.push({ source: label, href });
      }
    }
  }

  const mediaTotal = mediaDocs.length;
  const mediaVerified = mediaDocs.filter((m) =>
    isVerifiedRights({
      verificationStatus: m.verificationStatus as string | undefined,
      commercialUse: m.commercialUse as string | undefined,
      assetType: m.assetType as string | undefined,
    })
  ).length;
  const mediaPending = mediaDocs.filter(
    (m) => m.verificationStatus === "PENDING" || !m.verificationStatus
  ).length;
  const mediaRejected = mediaDocs.filter(
    (m) => m.verificationStatus === "REJECTED"
  ).length;
  const amazonProvidedStored = mediaDocs.filter(
    (m) => m.assetType === "AMAZON_PROVIDED_CONTENT"
  ).length;

  const targets: ReadinessTarget[] = [
    {
      id: "products",
      label: "Genuine published recommendations",
      current: publishedGenuineProductsInActiveCategories.length,
      target: READINESS_TARGETS.genuineProducts,
      note: "Sample/slug sample-* entries are excluded. Only truthful, original, editorially complete entries count.",
      actionHref: "/admin/products/new",
    },
    {
      id: "guides",
      label: "Original published guides",
      current: publishedGuides.length,
      target: READINESS_TARGETS.originalGuides,
      note: "Counts genuine published articles/guides outside sample-* data.",
      actionHref: "/admin/articles/new",
    },
    {
      id: "collections",
      label: "Genuine published collections",
      current: publishedCollections.length,
      target: READINESS_TARGETS.genuineCollections,
      note: "Counts genuine published collections outside sample-* data.",
      actionHref: "/admin/collections",
    },
    {
      id: "focus-categories",
      label: "Focus categories with genuine published products",
      current: focusCategoriesWithPublishedProducts.length,
      target: READINESS_TARGETS.focusCategoriesWithPublishedProducts,
      note: "Books, Gifts, and Home Decor must each contain genuine published recommendations before activation.",
      actionHref: "/admin/categories",
    },
  ];

  const mediaRightsClean =
    unverifiedPublicRefs.length === 0 &&
    amazonProvidedStored === 0 &&
    mediaRejected === 0;
  const targetDepthMet = targets.every((t) => t.current >= t.target);
  const contentFieldsComplete = productIssueDetails.length === 0;
  const seoComplete =
    missingSeo.length === 0 &&
    !canonicalBaseIsLocal &&
    hasText(settings.seoDefaults.title) &&
    hasText(settings.seoDefaults.description);
  const legalPagesPresent = missingLegal.length === 0;
  const legalReviewed = Boolean(settings.legalReviewedAt);
  const legalTemplatesEdited = placeholderLegal.length === 0;
  const contactReady = contactEmailLooksReal;
  const sampleClean = samplePublishedItems === 0;
  const linksClean = brokenInternalLinks.length === 0;
  const focusConfigured =
    focusCategoryDocs.length === FOCUS_CATEGORY_SLUGS.length;

  const checks: ReadinessCheck[] = [
    {
      id: "targets",
      label: "Content depth targets met",
      passed: targetDepthMet,
      detail: targetDepthMet
        ? "All genuine content targets are currently met."
        : targets
            .filter((t) => t.current < t.target)
            .map((t) => `${t.label}: ${t.current}/${t.target}`)
            .join("; "),
      actionHref: "/admin/products",
      actionLabel: "Review content",
    },
    {
      id: "category-taxonomy",
      label: "Books, Gifts, and Home Decor categories configured",
      passed: focusConfigured,
      detail: focusConfigured
        ? "All three focus categories exist in the CMS."
        : `Configured ${focusCategoryDocs.length}/3 focus categories.`,
      actionHref: "/admin/categories",
      actionLabel: "Manage categories",
    },
    {
      id: "media-rights",
      label: "Public images have verified commercial-use rights",
      passed: mediaRightsClean,
      detail: mediaRightsClean
        ? "All publicly referenced images are verified with commercial use allowed; no rejected or Amazon-provided cached assets remain."
        : `${unverifiedPublicRefs.length} publicly referenced image(s) are not verified; ${mediaRejected} rejected; ${amazonProvidedStored} Amazon-provided asset(s) stored in MongoDB.`,
      actionHref: "/admin/media",
      actionLabel: "Open media rights register",
    },
    {
      id: "product-editorial",
      label: "Published products have complete original editorial fields",
      passed: contentFieldsComplete,
      detail: contentFieldsComplete
        ? "Every genuine published product has its recommendation, strengths, limitations, target reader, considerations, source/basis, and last-reviewed date."
        : `${productIssueDetails.length} published product(s) have incomplete editorial fields.`,
      actionHref: "/admin/products",
      actionLabel: "Review products",
    },
    {
      id: "seo",
      label: "SEO metadata complete",
      passed: seoComplete,
      detail: seoComplete
        ? "Site SEO defaults and published content metadata are complete and canonical base is not localhost."
        : [
            missingSeo.length > 0
              ? `${missingSeo.length} published item(s) missing SEO title/description`
              : "",
            !hasText(settings.seoDefaults.title) ||
            !hasText(settings.seoDefaults.description)
              ? "default SEO title/description missing"
              : "",
            canonicalBaseIsLocal
              ? "canonical base URL is localhost/empty"
              : "",
          ]
            .filter(Boolean)
            .join("; "),
      actionHref: "/admin/settings",
      actionLabel: "Update SEO settings",
    },
    {
      id: "legal-pages",
      label: "Trust and legal pages contain complete content",
      passed: legalPagesPresent,
      detail: legalPagesPresent
        ? "All required trust/legal pages have substantive content."
        : `Missing content: ${missingLegal.join(", ")}.`,
      actionHref: "/admin/settings",
      actionLabel: "Edit trust & legal pages",
    },
    {
      id: "legal-reviewed",
      label: "Trust and legal pages have a human review date",
      passed: legalReviewed && legalTemplatesEdited,
      detail: legalReviewed
        ? legalTemplatesEdited
          ? "Legal review date is recorded and template notices have been replaced."
          : `Review date recorded, but template wording still appears in: ${placeholderLegal.join(", ")}.`
        : legalTemplatesEdited
          ? "No legal review date has been recorded by the site owner."
          : `No legal review date recorded and template wording still appears in: ${placeholderLegal.join(", ")}.`,
      actionHref: "/admin/settings",
      actionLabel: "Review legal content",
    },
    {
      id: "contact",
      label: "Real contact email configured",
      passed: contactReady,
      detail: contactReady
        ? "A non-placeholder contact email is configured."
        : "Contact email is still a placeholder or missing. Set a real monitored email before applying.",
      actionHref: "/admin/settings",
      actionLabel: "Update contact email",
    },
    {
      id: "affiliate-truthfulness",
      label: "Affiliate status and disclosure are truthful",
      passed: !prematureActivation && disclosureTruthful,
      detail:
        !prematureActivation && disclosureTruthful
          ? `Programme status is ${amazonStatus}; no premature active links or enrolled earnings claim detected.`
          : [
              prematureActivation
                ? "Affiliate CTAs or active product links are enabled before enrollment/approval."
                : "",
              !disclosureTruthful
                ? "Disclosure claims an enrolled Amazon Associate relationship while status is not enrolled."
                : "",
            ]
              .filter(Boolean)
              .join("; "),
      actionHref: "/admin/affiliate",
      actionLabel: "Review affiliate settings",
    },
    {
      id: "sample-content",
      label: "Published sample/placeholder content removed",
      passed: sampleClean,
      detail: sampleClean
        ? "No active published sample-* placeholder entries remain."
        : `${samplePublishedItems} active published sample-* item(s) remain. They are excluded from genuine readiness counts and should be cleaned before applying.`,
      actionHref: "/admin/products",
      actionLabel: "Review sample content",
    },
    {
      id: "internal-links",
      label: "Internal links resolve",
      passed: linksClean,
      detail: linksClean
        ? "No broken internal links were detected in published content, legal pages, or footer links."
        : `${brokenInternalLinks.length} broken internal link(s) detected.`,
      actionHref: "/admin/articles",
      actionLabel: "Review links",
    },
  ];

  const blockers: ReadinessBlocker[] = [];
  for (const check of checks) {
    if (check.passed) continue;
    blockers.push({
      category: check.label,
      message: check.detail,
      actionHref: check.actionHref,
      actionLabel: check.actionLabel,
    });
  }
  for (const item of productIssueDetails.slice(0, 8)) {
    blockers.push({
      category: "Product editorial gap",
      message: `${item.name}: needs ${item.issues.join(", ")}.`,
      actionHref: "/admin/products",
      actionLabel: "Open products",
    });
  }
  for (const ref of unverifiedPublicRefs.slice(0, 8)) {
    blockers.push({
      category: "Image rights gap",
      message: `Media ${ref.mediaId} used by ${ref.usage.join(", ")} is not verified for public commercial use.`,
      actionHref: "/admin/media/register",
      actionLabel: "Open rights register",
    });
  }
  for (const broken of brokenInternalLinks.slice(0, 8)) {
    blockers.push({
      category: "Broken internal link",
      message: `${broken.source} links to missing path ${broken.href}.`,
      actionHref: "/admin/articles",
      actionLabel: "Fix link",
    });
  }

  const passedCount = checks.filter((c) => c.passed).length;
  const overallStatus: AmazonReadinessSnapshot["overallStatus"] =
    passedCount === checks.length && targetDepthMet
      ? "PREPARED_FOR_MANUAL_APPLICATION"
      : "NOT_READY";

  return {
    generatedAt: new Date().toISOString(),
    overallStatus,
    checklist: { passed: passedCount, total: checks.length },
    programStatus: amazonStatus,
    targets,
    checks,
    blockers,
    contentCounts: {
      genuinePublishedProducts: publishedGenuineProducts.length,
      genuineDraftProducts: genuineProducts.filter((p) => p.status === "DRAFT")
        .length,
      publishedGuides: publishedGuides.length,
      draftGuides: genuineArticles.filter((a) => a.status === "DRAFT").length,
      publishedCollections: publishedCollections.length,
      draftCollections: genuineCollections.filter((c) => c.status === "DRAFT")
        .length,
      focusCategoriesConfigured: focusCategoryDocs.length,
      focusCategoriesWithPublishedProducts:
        focusCategoriesWithPublishedProducts.length,
      samplePublishedItems,
    },
    mediaSummary: {
      total: mediaTotal,
      verified: mediaVerified,
      pending: mediaPending,
      rejected: mediaRejected,
      publiclyReferencedUnverified: unverifiedPublicRefs.length,
      amazonProvidedStored,
    },
    affiliateSummary: {
      programStatus: amazonStatus,
      affiliateEnabled: settings.affiliateSettings.affiliateEnabled,
      productsWithAffiliateUrl,
      activeProductAffiliateLinks,
      disclosureShort: settings.affiliateSettings.disclosureShort,
    },
    disclaimer:
      "This dashboard is an internal preparation checklist based on actual CMS and database records. It does not predict, guarantee, or estimate Amazon Associates approval. Approval and programme terms are decided solely by Amazon. Never fabricate products, reviews, purchases, personal testing, prices, ratings, discounts, or approval claims.",
  };
}

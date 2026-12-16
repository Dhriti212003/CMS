import type { Metadata } from "next";
import { getSiteUrl } from "@/config/env";
import { buildCanonicalUrl } from "@/lib/utils";

export interface BuildMetadataInput {
  title: string;
  description: string;
  pathname: string;
  imageUrl?: string | null;
  type?: "website" | "article";
  siteName?: string;
  noIndex?: boolean;
}

export function buildPageMetadata(input: BuildMetadataInput): Metadata {
  const siteUrl = getSiteUrl();
  const canonical = buildCanonicalUrl(input.pathname);
  const fullTitle = input.siteName
    ? `${input.title} | ${input.siteName}`
    : input.title;

  const resolvedImage = input.imageUrl
    ? input.imageUrl.startsWith("http")
      ? input.imageUrl
      : `${siteUrl}${input.imageUrl.startsWith("/") ? "" : "/"}${input.imageUrl}`
    : undefined;

  return {
    title: fullTitle,
    description: input.description,
    alternates: {
      canonical,
    },
    robots: input.noIndex
      ? { index: false, follow: false }
      : { index: true, follow: true },
    openGraph: {
      title: fullTitle,
      description: input.description,
      url: canonical,
      type: input.type || "website",
      ...(input.siteName ? { siteName: input.siteName } : {}),
      ...(resolvedImage
        ? {
            images: [
              {
                url: resolvedImage,
                alt: input.title,
              },
            ],
          }
        : {}),
    },
    twitter: {
      card: resolvedImage ? "summary_large_image" : "summary",
      title: fullTitle,
      description: input.description,
      ...(resolvedImage ? { images: [resolvedImage] } : {}),
    },
  };
}

export function buildOrganizationJsonLd(params: {
  siteName: string;
  description: string;
  logoUrl?: string | null;
  socialUrls?: string[];
}) {
  const siteUrl = getSiteUrl();
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: params.siteName,
    url: siteUrl,
    description: params.description,
    ...(params.logoUrl
      ? {
          logo: params.logoUrl.startsWith("http")
            ? params.logoUrl
            : `${siteUrl}${params.logoUrl}`,
        }
      : {}),
    ...(params.socialUrls && params.socialUrls.length > 0
      ? { sameAs: params.socialUrls }
      : {}),
  };
}

export function buildWebSiteJsonLd(siteName: string) {
  const siteUrl = getSiteUrl();
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: siteName,
    url: siteUrl,
    potentialAction: {
      "@type": "SearchAction",
      target: `${siteUrl}/search?q={search_term_string}`,
      "query-input": "required name=search_term_string",
    },
  };
}

export function buildBreadcrumbJsonLd(
  items: Array<{ name: string; pathname: string }>
) {
  const siteUrl = getSiteUrl();
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, idx) => ({
      "@type": "ListItem",
      position: idx + 1,
      name: item.name,
      item: `${siteUrl}${item.pathname === "/" ? "" : item.pathname}`,
    })),
  };
}

/**
 * Product structured data without fabricated offers, prices, or ratings.
 */
export function buildProductJsonLd(params: {
  name: string;
  description: string;
  slug: string;
  brand?: string;
  imageUrl?: string | null;
  categoryName?: string;
}) {
  const siteUrl = getSiteUrl();
  return {
    "@context": "https://schema.org",
    "@type": "Product",
    name: params.name,
    description: params.description,
    url: `${siteUrl}/products/${params.slug}`,
    ...(params.brand
      ? { brand: { "@type": "Brand", name: params.brand } }
      : {}),
    ...(params.categoryName ? { category: params.categoryName } : {}),
    ...(params.imageUrl
      ? {
          image: params.imageUrl.startsWith("http")
            ? params.imageUrl
            : `${siteUrl}${params.imageUrl}`,
        }
      : {}),
  };
}

export function buildArticleJsonLd(params: {
  title: string;
  description: string;
  slug: string;
  authorName: string;
  publishedAt?: Date | string | null;
  updatedAt?: Date | string | null;
  imageUrl?: string | null;
  siteName: string;
}) {
  const siteUrl = getSiteUrl();
  return {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: params.title,
    description: params.description,
    mainEntityOfPage: `${siteUrl}/blog/${params.slug}`,
    author: {
      "@type": "Person",
      name: params.authorName,
    },
    publisher: {
      "@type": "Organization",
      name: params.siteName,
    },
    ...(params.publishedAt
      ? { datePublished: new Date(params.publishedAt).toISOString() }
      : {}),
    ...(params.updatedAt
      ? { dateModified: new Date(params.updatedAt).toISOString() }
      : {}),
    ...(params.imageUrl
      ? {
          image: params.imageUrl.startsWith("http")
            ? params.imageUrl
            : `${siteUrl}${params.imageUrl}`,
        }
      : {}),
  };
}

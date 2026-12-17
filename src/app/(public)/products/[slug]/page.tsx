import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { Check, AlertCircle, ShieldCheck, Calendar } from "lucide-react";
import {
  getPublicProductBySlug,
  listPublicProducts,
} from "@/modules/products/service";
import { listPublicCollections } from "@/modules/collections/service";
import { listPublicArticles } from "@/modules/articles/service";
import { getPublicSiteSettings } from "@/modules/settings/service";
import {
  buildBreadcrumbJsonLd,
  buildPageMetadata,
  buildProductJsonLd,
} from "@/lib/seo";
import { formatDate } from "@/lib/utils";
import { Breadcrumbs } from "@/components/public/breadcrumbs";
import { ImageGallery } from "@/components/public/image-gallery";
import { AffiliateCta } from "@/components/public/affiliate-cta";
import { ShareLinkButton } from "@/components/public/share-link-button";
import { ProductCard } from "@/components/public/product-card";
import { CollectionCard } from "@/components/public/collection-card";
import { ArticleCard } from "@/components/public/article-card";
import { AnalyticsViewTracker } from "@/components/public/analytics-tracker";
import { Badge } from "@/components/ui/badge";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const [product, siteData] = await Promise.all([
    getPublicProductBySlug(slug),
    getPublicSiteSettings(),
  ]);
  if (!product) {
    return { title: "Product not found" };
  }

  return buildPageMetadata({
    title: product.seo.title || product.name,
    description: product.seo.description || product.shortDescription,
    pathname: `/products/${product.slug}`,
    imageUrl: product.seo.socialImageId
      ? `/api/media/${product.seo.socialImageId}`
      : product.mainImageUrl,
    siteName: siteData.settings.siteName,
  });
}

export default async function ProductDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const [product, siteData] = await Promise.all([
    getPublicProductBySlug(slug),
    getPublicSiteSettings(),
  ]);

  if (!product) {
    notFound();
  }

  const { settings } = siteData;
  const affiliateEnabled = settings.affiliateSettings.affiliateEnabled;
  const showAffiliateCta =
    affiliateEnabled &&
    product.status === "PUBLISHED" &&
    Boolean(product.affiliate.url) &&
    product.affiliate.isActive;

  const galleryImages = [
    ...(product.mainImageUrl ? [product.mainImageUrl] : []),
    ...product.imageUrls.filter((u) => u !== product.mainImageUrl),
  ];

  const [relatedProdsRes, collectionsRes, articlesRes] = await Promise.all([
    listPublicProducts({
      categorySlug: product.categorySlug,
      pageSize: 5,
    }),
    listPublicCollections({ pageSize: 20 }),
    listPublicArticles({ pageSize: 15 }),
  ]);

  const relatedProducts = relatedProdsRes.items
    .filter((p) => p._id !== product._id)
    .slice(0, 4);
  const relatedCollections = collectionsRes.items
    .filter((c) => c.productIds.includes(product._id))
    .slice(0, 3);
  const relatedArticles = articlesRes.items
    .filter(
      (a) =>
        a.relatedProductIds.includes(product._id) ||
        a.categoryId === product.categoryId
    )
    .slice(0, 3);

  const productJsonLd = buildProductJsonLd({
    name: product.name,
    description: product.shortDescription,
    slug: product.slug,
    brand: product.brand || undefined,
    imageUrl: product.mainImageUrl,
    categoryName: product.categoryName,
  });

  const breadcrumbJsonLd = buildBreadcrumbJsonLd([
    { name: "Home", pathname: "/" },
    { name: "Finds", pathname: "/products" },
    ...(product.categorySlug
      ? [
          {
            name: product.categoryName || "Category",
            pathname: `/categories/${product.categorySlug}`,
          },
        ]
      : []),
    { name: product.name, pathname: `/products/${product.slug}` },
  ]);

  return (
    <>
      <AnalyticsViewTracker
        resourceType="PRODUCT"
        resourceId={product._id}
        eventName="view_product"
        label={product.name}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(productJsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }}
      />

      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        <Breadcrumbs
          items={[
            { label: "Home", href: "/" },
            { label: "Finds", href: "/products" },
            ...(product.categorySlug
              ? [
                  {
                    label: product.categoryName || "Category",
                    href: `/categories/${product.categorySlug}`,
                  },
                ]
              : []),
            { label: product.name },
          ]}
        />

        {/* Hero Product Summary */}
        <div className="grid gap-10 lg:grid-cols-12">
          <div className="lg:col-span-6">
            <ImageGallery
              images={galleryImages}
              altBase={product.mainImageAlt || product.name}
            />
          </div>

          <div className="space-y-6 lg:col-span-6">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                {product.categorySlug && (
                  <Link
                    href={`/categories/${product.categorySlug}`}
                    className="text-xs font-semibold text-[var(--accent-primary)] hover:underline"
                  >
                    {product.categoryName}
                  </Link>
                )}
                {product.brand && (
                  <span className="text-xs text-[var(--text-muted)]">
                    Brand: {product.brand}
                  </span>
                )}
                {product.featured && <Badge variant="accent">Featured</Badge>}
                {product.trending && (
                  <Badge variant="sienna">Notable Pick</Badge>
                )}
              </div>

              <h1 className="mt-2 font-serif text-3xl font-semibold leading-tight sm:text-4xl">
                {product.name}
              </h1>

              <p className="mt-3 text-base leading-relaxed text-[var(--text-muted)]">
                {product.shortDescription}
              </p>
            </div>

            {showAffiliateCta && (
              <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)]/70 p-4">
                <AffiliateCta
                  productId={product._id}
                  productName={product.name}
                  affiliateUrl={product.affiliate.url}
                  isProductActive={product.affiliate.isActive}
                  affiliateEnabled={affiliateEnabled}
                  ctaLabel={settings.affiliateSettings.ctaLabel}
                  disclosureShort={settings.affiliateSettings.disclosureShort}
                  pageContext="product_detail"
                />
              </div>
            )}

            {/* Why we recommend it */}
            {product.recommendationReason && (
              <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-5">
                <h2 className="font-serif text-xl font-semibold">
                  Why we recommend it
                </h2>
                <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-[var(--text-muted)]">
                  {product.recommendationReason}
                </p>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border-hairline)] pt-4 text-xs text-[var(--text-muted)]">
              <div className="flex flex-wrap items-center gap-4">
                {product.publishedAt && (
                  <span className="inline-flex items-center gap-1">
                    <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                    Published {formatDate(product.publishedAt)}
                  </span>
                )}
                <span>Updated {formatDate(product.updatedAt)}</span>
              </div>
              <ShareLinkButton title={product.name} />
            </div>

            {product.tags.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {product.tags.map((tag) => (
                  <Link
                    key={tag}
                    href={`/products?tag=${encodeURIComponent(tag)}`}
                    className="rounded-full border border-[var(--border-hairline)] bg-[var(--bg-surface)]/70 px-3 py-1 text-xs text-[var(--text-primary)] hover:border-[var(--accent-primary)]"
                  >
                    #{tag}
                  </Link>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Detailed Breakdown */}
        <div className="mt-14 grid gap-8 lg:grid-cols-12">
          <div className="space-y-8 lg:col-span-8">
            <section className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-6">
              <h2 className="font-serif text-2xl font-semibold">Overview</h2>
              <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-[var(--text-primary)] sm:text-base">
                {product.description}
              </p>
              {(product.sourceInformation || product.lastReviewedAt) && (
                <div className="mt-4 space-y-1 border-t border-[var(--border-hairline)] pt-3 text-xs text-[var(--text-muted)]">
                  {product.sourceInformation && (
                    <p>
                      <span className="font-semibold text-[var(--text-primary)]">
                        Research basis:
                      </span>{" "}
                      {product.sourceInformation}
                    </p>
                  )}
                  {product.lastReviewedAt && (
                    <p>Last reviewed: {formatDate(product.lastReviewedAt)}</p>
                  )}
                </div>
              )}
            </section>

            {product.productType === "BOOK" && (
              <section className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-6">
                <h2 className="font-serif text-2xl font-semibold">Book details</h2>
                <dl className="mt-3 grid gap-3 text-sm sm:grid-cols-2">
                  {product.bookDetails.author && (
                    <div>
                      <dt className="text-xs font-semibold uppercase tracking-wide text-[var(--text-muted)]">
                        Author
                      </dt>
                      <dd className="mt-0.5 text-[var(--text-primary)]">
                        {product.bookDetails.author}
                      </dd>
                    </div>
                  )}
                  {product.bookDetails.genre && (
                    <div>
                      <dt className="text-xs font-semibold uppercase tracking-wide text-[var(--text-muted)]">
                        Genre
                      </dt>
                      <dd className="mt-0.5 text-[var(--text-primary)]">
                        {product.bookDetails.genre}
                      </dd>
                    </div>
                  )}
                  {product.bookDetails.edition && (
                    <div>
                      <dt className="text-xs font-semibold uppercase tracking-wide text-[var(--text-muted)]">
                        Edition
                      </dt>
                      <dd className="mt-0.5 text-[var(--text-primary)]">
                        {product.bookDetails.edition}
                      </dd>
                    </div>
                  )}
                  {product.bookDetails.isbn && (
                    <div>
                      <dt className="text-xs font-semibold uppercase tracking-wide text-[var(--text-muted)]">
                        ISBN
                      </dt>
                      <dd className="mt-0.5 text-[var(--text-primary)]">
                        {product.bookDetails.isbn}
                      </dd>
                    </div>
                  )}
                </dl>
                {product.bookDetails.readingPreferences && (
                  <div className="mt-4">
                    <h3 className="text-xs font-semibold uppercase tracking-wide text-[var(--text-muted)]">
                      Reading preferences & suitability
                    </h3>
                    <p className="mt-1 whitespace-pre-line text-sm leading-relaxed text-[var(--text-primary)]">
                      {product.bookDetails.readingPreferences}
                    </p>
                  </div>
                )}
              </section>
            )}

            {(product.pros.length > 0 || product.cons.length > 0) && (
              <section className="grid gap-5 sm:grid-cols-2">
                {product.pros.length > 0 && (
                  <div className="rounded-2xl border border-[#b7dcc5] bg-[#f4faf6] p-5">
                    <h3 className="font-serif text-lg font-semibold text-[#1d4c33]">
                      What stands out
                    </h3>
                    <ul className="mt-3 space-y-2 text-sm text-[#1f2421]">
                      {product.pros.map((pro, i) => (
                        <li key={i} className="flex items-start gap-2">
                          <Check
                            className="mt-0.5 h-4 w-4 shrink-0 text-[#2d5a43]"
                            aria-hidden="true"
                          />
                          <span>{pro}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {product.cons.length > 0 && (
                  <div className="rounded-2xl border border-[#e6cbbd] bg-[#fdf7f3] p-5">
                    <h3 className="font-serif text-lg font-semibold text-[#8a4724]">
                      Limitations to note
                    </h3>
                    <ul className="mt-3 space-y-2 text-sm text-[#1f2421]">
                      {product.cons.map((con, i) => (
                        <li key={i} className="flex items-start gap-2">
                          <AlertCircle
                            className="mt-0.5 h-4 w-4 shrink-0 text-[#b86b43]"
                            aria-hidden="true"
                          />
                          <span>{con}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </section>
            )}

            {(product.features.length > 0 || product.benefits.length > 0) && (
              <section className="grid gap-6 rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-6 sm:grid-cols-2">
                {product.features.length > 0 && (
                  <div>
                    <h3 className="font-serif text-lg font-semibold">
                      Key features
                    </h3>
                    <ul className="mt-2.5 list-disc space-y-1.5 pl-5 text-sm text-[var(--text-muted)]">
                      {product.features.map((f, i) => (
                        <li key={i}>{f}</li>
                      ))}
                    </ul>
                  </div>
                )}
                {product.benefits.length > 0 && (
                  <div>
                    <h3 className="font-serif text-lg font-semibold">
                      Everyday benefits
                    </h3>
                    <ul className="mt-2.5 list-disc space-y-1.5 pl-5 text-sm text-[var(--text-muted)]">
                      {product.benefits.map((b, i) => (
                        <li key={i}>{b}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </section>
            )}
          </div>

          <aside className="space-y-6 lg:col-span-4">
            {product.useCases.length > 0 && (
              <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-5">
                <h3 className="font-serif text-lg font-semibold">
                  Best use cases
                </h3>
                <ul className="mt-2.5 list-disc space-y-1.5 pl-5 text-sm text-[var(--text-muted)]">
                  {product.useCases.map((u, i) => (
                    <li key={i}>{u}</li>
                  ))}
                </ul>
              </div>
            )}

            {product.targetAudience.length > 0 && (
              <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-5">
                <h3 className="font-serif text-lg font-semibold">
                  Who it suits
                </h3>
                <ul className="mt-2.5 list-disc space-y-1.5 pl-5 text-sm text-[var(--text-muted)]">
                  {product.targetAudience.map((t, i) => (
                    <li key={i}>{t}</li>
                  ))}
                </ul>
              </div>
            )}

            {product.considerations.length > 0 && (
              <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-5">
                <h3 className="font-serif text-lg font-semibold">
                  Things to consider before buying
                </h3>
                <ul className="mt-2.5 list-disc space-y-1.5 pl-5 text-sm text-[var(--text-muted)]">
                  {product.considerations.map((c, i) => (
                    <li key={i}>{c}</li>
                  ))}
                </ul>
              </div>
            )}

            <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)]/70 p-5 text-xs leading-relaxed text-[var(--text-muted)]">
              <div className="mb-1.5 flex items-center gap-1.5 font-semibold text-[var(--text-primary)]">
                <ShieldCheck className="h-4 w-4 text-[var(--accent-primary)]" />
                Recommendation Note
              </div>
              <p>
                Recommendations are researched by our editors for everyday
                utility and durability.{" "}
                <Link href="/about" className="underline">
                  Read how we curate
                </Link>{" "}
                {" \u2014 "}
                <Link href="/affiliate-disclosure" className="underline">
                  Affiliate disclosure
                </Link>
              </p>
              {settings.affiliateSettings.disclosureShort && (
                <p className="mt-2">
                  {settings.affiliateSettings.disclosureShort}
                </p>
              )}
            </div>
          </aside>
        </div>

        {/* Related Products */}
        {relatedProducts.length > 0 && (
          <section className="mt-16">
            <h2 className="mb-6 font-serif text-2xl font-semibold">
              Related finds in {product.categoryName}
            </h2>
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {relatedProducts.map((p) => (
                <ProductCard
                  key={p._id}
                  product={p}
                  affiliateEnabled={affiliateEnabled}
                  ctaLabel={settings.affiliateSettings.ctaLabel}
                />
              ))}
            </div>
          </section>
        )}

        {/* Related Collections */}
        {relatedCollections.length > 0 && (
          <section className="mt-14">
            <h2 className="mb-6 font-serif text-2xl font-semibold">
              Featured in collections
            </h2>
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {relatedCollections.map((col) => (
                <CollectionCard key={col._id} collection={col} />
              ))}
            </div>
          </section>
        )}

        {/* Related Articles */}
        {relatedArticles.length > 0 && (
          <section className="mt-14">
            <h2 className="mb-6 font-serif text-2xl font-semibold">
              Helpful buying guides
            </h2>
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {relatedArticles.map((art) => (
                <ArticleCard key={art._id} article={art} />
              ))}
            </div>
          </section>
        )}
      </div>
    </>
  );
}

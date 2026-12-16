import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getPublicArticleBySlug, listPublicArticles } from "@/modules/articles/service";
import { getPublicSiteSettings } from "@/modules/settings/service";
import { ProductModel } from "@/modules/products/model";
import { getPublicProductBySlug, type SerializedProduct } from "@/modules/products/service";
import { listPublicCollections } from "@/modules/collections/service";
import {
  buildArticleJsonLd,
  buildBreadcrumbJsonLd,
  buildPageMetadata,
} from "@/lib/seo";
import { formatDate } from "@/lib/utils";
import { connectDB } from "@/lib/db";
import { Breadcrumbs } from "@/components/public/breadcrumbs";
import { ProductCard } from "@/components/public/product-card";
import { CollectionCard } from "@/components/public/collection-card";
import { ArticleCard } from "@/components/public/article-card";
import { ShareLinkButton } from "@/components/public/share-link-button";
import { AnalyticsViewTracker } from "@/components/public/analytics-tracker";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const [article, siteData] = await Promise.all([
    getPublicArticleBySlug(slug),
    getPublicSiteSettings(),
  ]);
  if (!article) return { title: "Article not found" };

  return buildPageMetadata({
    title: article.seo.title || article.title,
    description: article.seo.description || article.excerpt,
    pathname: `/blog/${article.slug}`,
    imageUrl: article.featuredImageUrl,
    type: "article",
    siteName: siteData.settings.siteName,
  });
}

export default async function ArticleDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const [article, siteData, moreArticlesRes, collectionsRes] = await Promise.all([
    getPublicArticleBySlug(slug),
    getPublicSiteSettings(),
    listPublicArticles({ pageSize: 6 }),
    listPublicCollections({ pageSize: 20 }),
  ]);

  if (!article) {
    notFound();
  }

  let recommendedProducts: SerializedProduct[] = [];
  if (article.relatedProductIds.length > 0) {
    await connectDB();
    const docs = await ProductModel.find({
      _id: { $in: article.relatedProductIds },
      status: "PUBLISHED",
    })
      .select("slug")
      .lean();
    const hydrated = await Promise.all(
      docs.map((d) => getPublicProductBySlug(d.slug))
    );
    recommendedProducts = hydrated.filter(
      (p): p is SerializedProduct => p !== null
    );
  }

  const relatedCollections = collectionsRes.items.filter((c) =>
    article.relatedCollectionIds.includes(c._id)
  );
  const relatedArticles = moreArticlesRes.items
    .filter((a) => a._id !== article._id)
    .slice(0, 3);

  const { settings } = siteData;
  const affiliateEnabled = settings.affiliateSettings.affiliateEnabled;

  const articleJsonLd = buildArticleJsonLd({
    title: article.title,
    description: article.excerpt,
    slug: article.slug,
    authorName: article.authorName,
    publishedAt: article.publishedAt,
    updatedAt: article.updatedAt,
    imageUrl: article.featuredImageUrl,
    siteName: settings.siteName,
  });

  const breadcrumbJsonLd = buildBreadcrumbJsonLd([
    { name: "Home", pathname: "/" },
    { name: "Buying Guides", pathname: "/blog" },
    { name: article.title, pathname: `/blog/${article.slug}` },
  ]);

  return (
    <>
      <AnalyticsViewTracker
        resourceType="ARTICLE"
        resourceId={article._id}
        eventName="view_article"
        label={article.title}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(articleJsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }}
      />

      <article className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
        <Breadcrumbs
          items={[
            { label: "Home", href: "/" },
            { label: "Buying Guides", href: "/blog" },
            { label: article.title },
          ]}
        />

        <header className="space-y-4">
          <div className="flex flex-wrap items-center gap-3 text-xs text-[var(--text-muted)]">
            {article.categoryName && article.categorySlug && (
              <Link
                href={`/categories/${article.categorySlug}`}
                className="font-semibold text-[var(--accent-primary)] hover:underline"
              >
                {article.categoryName}
              </Link>
            )}
            <span>By {article.authorName}</span>
            {article.publishedAt && (
              <span>Published {formatDate(article.publishedAt)}</span>
            )}
            <span>Updated {formatDate(article.updatedAt)}</span>
          </div>

          <h1 className="font-serif text-3xl font-semibold leading-tight sm:text-5xl">
            {article.title}
          </h1>
          <p className="max-w-3xl text-base leading-relaxed text-[var(--text-muted)] sm:text-lg">
            {article.excerpt}
          </p>
          <div className="flex items-center justify-between gap-4 pt-1">
            <ShareLinkButton title={article.title} />
          </div>
        </header>

        {article.featuredImageUrl && (
          <div className="mt-8 aspect-[16/9] overflow-hidden rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={article.featuredImageUrl}
              alt={article.title}
              className="h-full w-full object-cover"
            />
          </div>
        )}

        {affiliateEnabled && (
          <div className="mt-8 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)]/70 px-4 py-3 text-xs text-[var(--text-muted)]">
            {settings.affiliateSettings.disclosureShort}{" "}
            <Link href="/affiliate-disclosure" className="underline">
              Learn more
            </Link>
            .
          </div>
        )}

        <div className="mt-10 grid gap-10 lg:grid-cols-12">
          {article.headings.length > 0 && (
            <aside className="lg:col-span-4">
              <div className="sticky top-24 rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-5">
                <h2 className="font-serif text-base font-semibold">
                  In this guide
                </h2>
                <ul className="mt-3 space-y-2 text-sm">
                  {article.headings.map((h) => (
                    <li
                      key={h.id}
                      className={h.level === 3 ? "pl-4 text-xs" : ""}
                    >
                      <a
                        href={`#${h.id}`}
                        className="text-[var(--text-muted)] hover:text-[var(--accent-primary)] hover:underline"
                      >
                        {h.text}
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            </aside>
          )}

          <div
            className={
              article.headings.length > 0 ? "lg:col-span-8" : "lg:col-span-12"
            }
          >
            <div
              className="editorial-prose max-w-[72ch]"
              dangerouslySetInnerHTML={{ __html: article.renderedHtml }}
            />

            {article.tags.length > 0 && (
              <div className="mt-10 flex flex-wrap gap-2 border-t border-[var(--border-hairline)] pt-6">
                {article.tags.map((tag) => (
                  <Link
                    key={tag}
                    href={`/blog?tag=${encodeURIComponent(tag)}`}
                    className="rounded-full border border-[var(--border-hairline)] bg-[var(--bg-surface)]/60 px-3 py-1 text-xs hover:border-[var(--accent-primary)]"
                  >
                    #{tag}
                  </Link>
                ))}
              </div>
            )}
          </div>
        </div>

        {recommendedProducts.length > 0 && (
          <section className="mt-16 border-t border-[var(--border-hairline)] pt-10">
            <h2 className="mb-6 font-serif text-2xl font-semibold">
              Mentioned & recommended finds
            </h2>
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {recommendedProducts.map((p) => (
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

        {relatedCollections.length > 0 && (
          <section className="mt-14">
            <h2 className="mb-6 font-serif text-2xl font-semibold">
              Related collections
            </h2>
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {relatedCollections.map((col) => (
                <CollectionCard key={col._id} collection={col} />
              ))}
            </div>
          </section>
        )}

        {relatedArticles.length > 0 && (
          <section className="mt-14">
            <h2 className="mb-6 font-serif text-2xl font-semibold">
              More buying guides
            </h2>
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {relatedArticles.map((art) => (
                <ArticleCard key={art._id} article={art} />
              ))}
            </div>
          </section>
        )}
      </article>
    </>
  );
}

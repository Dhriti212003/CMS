import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getPublicCollectionBySlug, listPublicCollections } from "@/modules/collections/service";
import { listPublicArticles } from "@/modules/articles/service";
import { getPublicSiteSettings } from "@/modules/settings/service";
import { buildBreadcrumbJsonLd, buildPageMetadata } from "@/lib/seo";
import { Breadcrumbs } from "@/components/public/breadcrumbs";
import { ProductCard } from "@/components/public/product-card";
import { CollectionCard } from "@/components/public/collection-card";
import { ArticleCard } from "@/components/public/article-card";
import { ShareLinkButton } from "@/components/public/share-link-button";
import { AnalyticsViewTracker } from "@/components/public/analytics-tracker";
import { EmptyState } from "@/components/shared/empty-state";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const [data, siteData] = await Promise.all([
    getPublicCollectionBySlug(slug),
    getPublicSiteSettings(),
  ]);
  if (!data) return { title: "Collection not found" };

  return buildPageMetadata({
    title: data.collection.seo.title || data.collection.title,
    description:
      data.collection.seo.description ||
      data.collection.description ||
      `Explore ${data.collection.title}.`,
    pathname: `/collections/${data.collection.slug}`,
    imageUrl: data.collection.coverImageUrl,
    siteName: siteData.settings.siteName,
  });
}

export default async function CollectionDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const [data, siteData, otherCollectionsRes, articlesRes] = await Promise.all([
    getPublicCollectionBySlug(slug),
    getPublicSiteSettings(),
    listPublicCollections({ pageSize: 6 }),
    listPublicArticles({ pageSize: 10 }),
  ]);

  if (!data) {
    notFound();
  }

  const { collection, products } = data;
  const affiliateEnabled = siteData.settings.affiliateSettings.affiliateEnabled;
  const ctaLabel = siteData.settings.affiliateSettings.ctaLabel;

  const relatedCollections = otherCollectionsRes.items
    .filter((c) => c._id !== collection._id)
    .slice(0, 3);
  const relatedGuides = articlesRes.items
    .filter((a) => a.relatedCollectionIds.includes(collection._id))
    .slice(0, 3);

  const breadcrumbJsonLd = buildBreadcrumbJsonLd([
    { name: "Home", pathname: "/" },
    { name: "Collections", pathname: "/collections" },
    { name: collection.title, pathname: `/collections/${collection.slug}` },
  ]);

  return (
    <>
      <AnalyticsViewTracker
        resourceType="COLLECTION"
        resourceId={collection._id}
        eventName="view_collection"
        label={collection.title}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }}
      />

      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        <Breadcrumbs
          items={[
            { label: "Home", href: "/" },
            { label: "Collections", href: "/collections" },
            { label: collection.title },
          ]}
        />

        <div className="mb-10 grid gap-6 rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-6 sm:p-8 lg:grid-cols-12 lg:items-center">
          <div className="space-y-3 lg:col-span-7">
            <p className="text-xs font-semibold text-[var(--accent-secondary)]">
              Curated Collection · {products.length} published item
              {products.length === 1 ? "" : "s"}
            </p>
            <h1 className="font-serif text-3xl font-semibold sm:text-4xl">
              {collection.title}
            </h1>
            {collection.description && (
              <p className="text-sm leading-relaxed text-[var(--text-muted)] sm:text-base">
                {collection.description}
              </p>
            )}
            <div className="pt-2">
              <ShareLinkButton title={collection.title} />
            </div>
          </div>

          {collection.coverImageUrl && (
            <div className="aspect-[4/3] overflow-hidden rounded-xl bg-[var(--bg-surface)] lg:col-span-5">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={collection.coverImageUrl}
                alt={collection.title}
                className="h-full w-full object-cover"
              />
            </div>
          )}
        </div>

        {products.length === 0 ? (
          <EmptyState
            title="No published items in this collection yet"
            description="Items are being finalized by our editorial team."
            actionHref="/products"
            actionLabel="Browse all finds"
          />
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {products.map((product) => (
              <ProductCard
                key={product._id}
                product={product}
                affiliateEnabled={affiliateEnabled}
                ctaLabel={ctaLabel}
              />
            ))}
          </div>
        )}

        {relatedGuides.length > 0 && (
          <section className="mt-16">
            <h2 className="mb-6 font-serif text-2xl font-semibold">
              Related buying guides
            </h2>
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {relatedGuides.map((art) => (
                <ArticleCard key={art._id} article={art} />
              ))}
            </div>
          </section>
        )}

        {relatedCollections.length > 0 && (
          <section className="mt-14">
            <h2 className="mb-6 font-serif text-2xl font-semibold">
              More collections to explore
            </h2>
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {relatedCollections.map((col) => (
                <CollectionCard key={col._id} collection={col} />
              ))}
            </div>
          </section>
        )}
      </div>
    </>
  );
}

import type { Metadata } from "next";
import { Layers } from "lucide-react";
import { listPublicCollections } from "@/modules/collections/service";
import { getPublicSiteSettings } from "@/modules/settings/service";
import { buildPageMetadata } from "@/lib/seo";
import { Breadcrumbs } from "@/components/public/breadcrumbs";
import { CollectionCard } from "@/components/public/collection-card";
import { PaginationControls } from "@/components/shared/pagination-controls";
import { EmptyState } from "@/components/shared/empty-state";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const { settings } = await getPublicSiteSettings();
  return buildPageMetadata({
    title: "Curated Collections",
    description:
      "Themed sets of practical products paired together for desks, hostels, kitchens, and everyday life.",
    pathname: "/collections",
    siteName: settings.siteName,
  });
}

export default async function CollectionsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const sp = await searchParams;
  const result = await listPublicCollections({ page: sp.page, pageSize: 12 });

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "Collections" }]} />
      <div className="mb-8">
        <h1 className="font-serif text-3xl font-semibold sm:text-4xl">
          Curated Collections
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-[var(--text-muted)] sm:text-base">
          Cohesive sets of everyday products curated around real spaces and routines.
        </p>
      </div>

      {result.items.length === 0 ? (
        <EmptyState
          icon={<Layers className="h-5 w-5" />}
          title="No published collections yet"
          description="Curated collections published by our editors will appear here."
          actionHref="/products"
          actionLabel="Explore all finds"
        />
      ) : (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {result.items.map((col) => (
            <CollectionCard key={col._id} collection={col} />
          ))}
        </div>
      )}

      <PaginationControls
        pagination={result.pagination}
        buildHref={(p) => `/collections?page=${p}`}
      />
    </div>
  );
}

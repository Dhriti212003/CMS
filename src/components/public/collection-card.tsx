import Link from "next/link";
import { Layers } from "lucide-react";
import type { SerializedCollection } from "@/modules/collections/service";

export function CollectionCard({
  collection,
}: {
  collection: SerializedCollection;
}) {
  return (
    <Link
      href={`/collections/${collection.slug}`}
      className="group flex h-full flex-col overflow-hidden rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] transition-colors hover:border-[var(--accent-primary)]"
    >
      <div className="aspect-[4/3] w-full overflow-hidden bg-[var(--bg-surface)]">
        {collection.coverImageUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={collection.coverImageUrl}
            alt={collection.title}
            loading="lazy"
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-[var(--accent-primary)]">
            <Layers className="h-8 w-8" aria-hidden="true" />
          </div>
        )}
      </div>
      <div className="flex flex-1 flex-col p-4">
        <p className="text-xs font-medium text-[var(--accent-secondary)]">
          {collection.productCount} curated item{collection.productCount === 1 ? "" : "s"}
        </p>
        <h3 className="mt-1 font-serif text-xl font-semibold text-[var(--text-primary)] group-hover:text-[var(--accent-primary)]">
          {collection.title}
        </h3>
        {collection.description && (
          <p className="mt-1.5 line-clamp-2 text-sm text-[var(--text-muted)]">
            {collection.description}
          </p>
        )}
      </div>
    </Link>
  );
}

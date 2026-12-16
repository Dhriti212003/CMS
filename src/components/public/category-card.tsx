import Link from "next/link";
import { FolderOpen } from "lucide-react";
import type { SerializedCategory } from "@/modules/categories/service";

export function CategoryCard({ category }: { category: SerializedCategory }) {
  return (
    <Link
      href={`/categories/${category.slug}`}
      className="group flex flex-col overflow-hidden rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] transition-colors hover:border-[var(--accent-primary)]"
    >
      <div className="aspect-[16/10] w-full overflow-hidden bg-[var(--bg-surface)]">
        {category.imageUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={category.imageUrl}
            alt={category.name}
            loading="lazy"
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-[var(--accent-primary)]">
            <FolderOpen className="h-7 w-7" aria-hidden="true" />
          </div>
        )}
      </div>
      <div className="p-4">
        <h3 className="font-serif text-lg font-semibold text-[var(--text-primary)] group-hover:text-[var(--accent-primary)]">
          {category.name}
        </h3>
        {category.description && (
          <p className="mt-1 line-clamp-2 text-sm text-[var(--text-muted)]">
            {category.description}
          </p>
        )}
      </div>
    </Link>
  );
}

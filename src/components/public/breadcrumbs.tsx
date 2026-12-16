import Link from "next/link";
import { ChevronRight } from "lucide-react";

export function Breadcrumbs({
  items,
}: {
  items: Array<{ label: string; href?: string }>;
}) {
  return (
    <nav aria-label="Breadcrumb" className="mb-5 flex flex-wrap items-center gap-1.5 text-xs text-[var(--text-muted)]">
      {items.map((item, idx) => (
        <span key={`${item.label}-${idx}`} className="flex items-center gap-1.5">
          {idx > 0 && <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />}
          {item.href ? (
            <Link
              href={item.href}
              className="hover:text-[var(--accent-primary)] hover:underline"
            >
              {item.label}
            </Link>
          ) : (
            <span className="font-medium text-[var(--text-primary)]">
              {item.label}
            </span>
          )}
        </span>
      ))}
    </nav>
  );
}

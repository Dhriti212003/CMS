"use client";

import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import type { PaginationMeta } from "@/lib/response";

export function PaginationControls({
  pagination,
  buildHref,
}: {
  pagination: PaginationMeta;
  buildHref: (page: number) => string;
}) {
  if (pagination.totalPages <= 1) return null;

  const { page, totalPages, hasPreviousPage, hasNextPage, totalRecords } =
    pagination;

  return (
    <nav
      aria-label="Pagination"
      className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-[var(--border-hairline)] pt-5 text-sm"
    >
      <p className="text-[var(--text-muted)]">
        Page <span className="font-medium text-[var(--text-primary)]">{page}</span>{" "}
        of{" "}
        <span className="font-medium text-[var(--text-primary)]">
          {totalPages}
        </span>{" "}
        ({totalRecords} total)
      </p>
      <div className="flex items-center gap-2">
        {hasPreviousPage ? (
          <Link
            href={buildHref(page - 1)}
            className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-3 py-1.5 font-medium text-[var(--text-primary)] hover:bg-[var(--bg-surface)]"
          >
            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            Previous
          </Link>
        ) : (
          <span className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)]/40 px-3 py-1.5 text-[var(--text-muted)] opacity-60">
            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            Previous
          </span>
        )}
        {hasNextPage ? (
          <Link
            href={buildHref(page + 1)}
            className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-3 py-1.5 font-medium text-[var(--text-primary)] hover:bg-[var(--bg-surface)]"
          >
            Next
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        ) : (
          <span className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)]/40 px-3 py-1.5 text-[var(--text-muted)] opacity-60">
            Next
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </span>
        )}
      </div>
    </nav>
  );
}

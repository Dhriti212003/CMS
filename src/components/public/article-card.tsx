import Link from "next/link";
import { BookOpen } from "lucide-react";
import type { SerializedArticle } from "@/modules/articles/service";
import { formatDate } from "@/lib/utils";

export function ArticleCard({ article }: { article: SerializedArticle }) {
  return (
    <article className="group flex h-full flex-col overflow-hidden rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] transition-colors hover:border-[var(--border-strong)]">
      <Link
        href={`/blog/${article.slug}`}
        className="block aspect-[16/10] w-full overflow-hidden bg-[var(--bg-surface)]"
      >
        {article.featuredImageUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={article.featuredImageUrl}
            alt={article.title}
            loading="lazy"
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-[var(--accent-primary)]">
            <BookOpen className="h-7 w-7" aria-hidden="true" />
          </div>
        )}
      </Link>
      <div className="flex flex-1 flex-col p-5">
        <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--text-muted)]">
          {article.categoryName && (
            <span className="font-medium text-[var(--accent-primary)]">
              {article.categoryName}
            </span>
          )}
          {article.publishedAt && (
            <span>{formatDate(article.publishedAt)}</span>
          )}
        </div>
        <h3 className="mt-1.5 font-serif text-xl font-semibold leading-snug text-[var(--text-primary)]">
          <Link
            href={`/blog/${article.slug}`}
            className="hover:text-[var(--accent-primary)]"
          >
            {article.title}
          </Link>
        </h3>
        <p className="mt-2 line-clamp-3 flex-1 text-sm text-[var(--text-muted)]">
          {article.excerpt}
        </p>
        <Link
          href={`/blog/${article.slug}`}
          className="mt-4 text-xs font-semibold text-[var(--accent-primary)] hover:underline"
        >
          Read buying guide
        </Link>
      </div>
    </article>
  );
}

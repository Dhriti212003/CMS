import Link from "next/link";
import { ImageIcon } from "lucide-react";
import type { SerializedProduct } from "@/modules/products/service";
import { Badge } from "@/components/ui/badge";
import { AffiliateCta } from "./affiliate-cta";

export function ProductCard({
  product,
  affiliateEnabled = false,
  ctaLabel = "View on Amazon",
}: {
  product: SerializedProduct;
  affiliateEnabled?: boolean;
  ctaLabel?: string;
}) {
  return (
    <article className="group flex h-full flex-col overflow-hidden rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] transition-colors hover:border-[var(--border-strong)]">
      <Link
        href={`/products/${product.slug}`}
        className="relative block aspect-[4/3] w-full overflow-hidden bg-[var(--bg-surface)]"
      >
        {product.mainImageUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={product.mainImageUrl}
            alt={product.mainImageAlt || product.name}
            loading="lazy"
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-[var(--text-muted)]">
            <ImageIcon className="h-8 w-8" aria-hidden="true" />
          </div>
        )}
        {(product.featured || product.trending) && (
          <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
            {product.featured && <Badge variant="accent">Featured</Badge>}
            {product.trending && <Badge variant="sienna">Notable Pick</Badge>}
          </div>
        )}
      </Link>

      <div className="flex flex-1 flex-col p-4">
        {product.categoryName && (
          <p className="text-xs font-medium text-[var(--accent-primary)]">
            {product.categoryName}
          </p>
        )}

        <h3 className="mt-1 font-serif text-lg font-semibold leading-snug text-[var(--text-primary)]">
          <Link
            href={`/products/${product.slug}`}
            className="hover:text-[var(--accent-primary)]"
          >
            {product.name}
          </Link>
        </h3>

        <p className="mt-1.5 line-clamp-2 flex-1 text-sm text-[var(--text-muted)]">
          {product.shortDescription}
        </p>

        <div className="mt-4 flex flex-col gap-2 border-t border-[var(--border-hairline)] pt-3">
          <Link
            href={`/products/${product.slug}`}
            className="text-xs font-semibold text-[var(--accent-primary)] hover:underline"
          >
            Read why we recommend it
          </Link>
          <AffiliateCta
            productId={product._id}
            productName={product.name}
            affiliateUrl={product.affiliate.url}
            isProductActive={product.affiliate.isActive}
            affiliateEnabled={affiliateEnabled}
            ctaLabel={ctaLabel}
            pageContext="product_card"
            compact
          />
        </div>
      </div>
    </article>
  );
}

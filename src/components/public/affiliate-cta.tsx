"use client";

import { ExternalLink } from "lucide-react";
import { isValidAmazonAffiliateUrl } from "@/lib/utils";

declare global {
  interface Window {
    gtag?: (...args: unknown[]) => void;
  }
}

export function AffiliateCta({
  productId,
  productName,
  affiliateUrl,
  isProductActive,
  affiliateEnabled,
  ctaLabel = "View on Amazon",
  disclosureShort,
  pageContext = "product_detail",
  compact = false,
}: {
  productId: string;
  productName: string;
  affiliateUrl: string;
  isProductActive: boolean;
  affiliateEnabled: boolean;
  ctaLabel?: string;
  disclosureShort?: string;
  pageContext?: string;
  compact?: boolean;
}) {
  if (
    !affiliateEnabled ||
    !isProductActive ||
    !affiliateUrl ||
    !isValidAmazonAffiliateUrl(affiliateUrl)
  ) {
    return null;
  }

  function handleOutboundClick() {
    try {
      if (typeof window !== "undefined" && typeof window.gtag === "function") {
        window.gtag("event", "affiliate_click", {
          product_id: productId,
          product_name: productName,
          page_context: pageContext,
        });
      }
      if (typeof navigator !== "undefined" && "sendBeacon" in navigator) {
        const blob = new Blob(
          [
            JSON.stringify({
              resourceType: "PRODUCT",
              resourceId: productId,
              eventType: "affiliate_click",
            }),
          ],
          { type: "application/json" }
        );
        navigator.sendBeacon("/api/analytics/event", blob);
      }
    } catch {
      // Never block outbound Amazon navigation if analytics fails
    }
  }

  return (
    <div className={compact ? "pt-2" : "space-y-2"}>
      <a
        href={affiliateUrl}
        target="_blank"
        rel="sponsored noopener noreferrer"
        onClick={handleOutboundClick}
        className={`inline-flex items-center justify-center gap-2 rounded-lg bg-[var(--accent-primary)] font-medium text-white transition-colors hover:bg-[var(--accent-primary-hover)] ${
          compact ? "w-full px-3 py-2 text-xs" : "px-5 py-3 text-sm"
        }`}
      >
        <span>{ctaLabel}</span>
        <ExternalLink className={compact ? "h-3.5 w-3.5" : "h-4 w-4"} aria-hidden="true" />
      </a>
      {!compact && disclosureShort && (
        <p className="text-xs leading-relaxed text-[var(--text-muted)]">
          {disclosureShort}
        </p>
      )}
    </div>
  );
}

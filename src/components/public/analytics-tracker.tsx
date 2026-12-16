"use client";

import { useEffect } from "react";

export function AnalyticsViewTracker({
  resourceType,
  resourceId,
  eventName,
  label,
}: {
  resourceType: "PRODUCT" | "COLLECTION" | "ARTICLE";
  resourceId: string;
  eventName: "view_product" | "view_collection" | "view_article";
  label: string;
}) {
  useEffect(() => {
    try {
      if (typeof window !== "undefined" && typeof window.gtag === "function") {
        window.gtag("event", eventName, {
          resource_id: resourceId,
          item_name: label,
        });
      }
      fetch("/api/analytics/event", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          resourceType,
          resourceId,
          eventType: "view",
        }),
      }).catch(() => {});
    } catch {
      // Never impact rendering
    }
  }, [resourceType, resourceId, eventName, label]);

  return null;
}

"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { formatDate } from "@/lib/utils";

interface AffiliateOverviewData {
  settings: {
    affiliateEnabled: boolean;
    disclosureShort: string;
    ctaLabel: string;
  };
  summary: {
    totalProducts: number;
    withLinks: number;
    withoutLinks: number;
    activeLinks: number;
    inactiveLinks: number;
  };
  products: Array<{
    _id: string;
    name: string;
    slug: string;
    status: string;
    affiliateUrl: string;
    isActive: boolean;
    affiliateUpdatedAt: string | null;
  }>;
}

export default function AdminAffiliatePage() {
  const [data, setData] = useState<AffiliateOverviewData | null>(null);
  const [affiliateEnabled, setAffiliateEnabled] = useState(false);
  const [disclosureShort, setDisclosureShort] = useState("");
  const [ctaLabel, setCtaLabel] = useState("View on Amazon");
  const [savingGlobal, setSavingGlobal] = useState(false);

  const [edits, setEdits] = useState<
    Record<string, { url: string; isActive: boolean }>
  >({});
  const [savingProductId, setSavingProductId] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    const res = await fetch("/api/admin/affiliate");
    const json = await res.json();
    if (json.success) {
      const payload = json.data as AffiliateOverviewData;
      setData(payload);
      setAffiliateEnabled(payload.settings.affiliateEnabled);
      setDisclosureShort(payload.settings.disclosureShort);
      setCtaLabel(payload.settings.ctaLabel);
      const map: Record<string, { url: string; isActive: boolean }> = {};
      for (const p of payload.products) {
        map[p._id] = { url: p.affiliateUrl, isActive: p.isActive };
      }
      setEdits(map);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  async function handleSaveGlobal(e: React.FormEvent) {
    e.preventDefault();
    setSavingGlobal(true);
    try {
      const res = await fetch("/api/admin/settings/affiliate", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ affiliateEnabled, disclosureShort, ctaLabel }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        toast.error(json?.error?.message || "Failed to save affiliate settings.");
        return;
      }
      toast.success("Global affiliate configuration updated.");
      await loadData();
    } finally {
      setSavingGlobal(false);
    }
  }

  async function handleSaveProduct(productId: string) {
    const entry = edits[productId];
    if (!entry) return;
    setSavingProductId(productId);
    try {
      const res = await fetch("/api/admin/affiliate", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productId,
          url: entry.url,
          isActive: entry.isActive,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        toast.error(json?.error?.message || "Invalid Amazon affiliate URL.");
        return;
      }
      toast.success("Product affiliate link updated.");
      await loadData();
    } finally {
      setSavingProductId(null);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-serif text-3xl font-semibold">
          Amazon Affiliate Management
        </h1>
        <p className="mt-1 text-sm text-[var(--text-muted)]">
          Keep global affiliate links disabled until Amazon Associates approval is complete, or manage validated product links once approved.
        </p>
      </div>

      {data && (
        <div className="grid gap-4 sm:grid-cols-5">
          {[
            { label: "Total products", val: data.summary.totalProducts },
            { label: "With affiliate URL", val: data.summary.withLinks },
            { label: "Without URL", val: data.summary.withoutLinks },
            { label: "Active links", val: data.summary.activeLinks },
            { label: "Inactive links", val: data.summary.inactiveLinks },
          ].map((stat) => (
            <Card key={stat.label}>
              <CardContent className="pt-4">
                <p className="text-xs text-[var(--text-muted)]">{stat.label}</p>
                <p className="mt-1 font-serif text-2xl font-semibold">
                  {stat.val}
                </p>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Global Feature Flag */}
      <Card>
        <CardHeader>
          <CardTitle>Global Affiliate Settings</CardTitle>
          <CardDescription>
            When disabled, Amazon CTAs stay hidden everywhere on the public website while all product pages remain fully functional.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSaveGlobal} className="space-y-4">
            <div className="flex items-center justify-between rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-4">
              <div>
                <p className="font-medium">
                  Enable Amazon affiliate CTAs publicly
                </p>
                <p className="text-xs text-[var(--text-muted)]">
                  Default is OFF until Amazon Associates approval is granted.
                </p>
              </div>
              <Switch
                checked={affiliateEnabled}
                onCheckedChange={setAffiliateEnabled}
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <Label htmlFor="aff-cta">CTA button label</Label>
                <Input
                  id="aff-cta"
                  value={ctaLabel}
                  onChange={(e) => setCtaLabel(e.target.value)}
                  className="mt-1.5"
                />
              </div>
              <div>
                <Label htmlFor="aff-disc">Short inline disclosure</Label>
                <Textarea
                  id="aff-disc"
                  value={disclosureShort}
                  onChange={(e) => setDisclosureShort(e.target.value)}
                  className="mt-1.5 min-h-[76px]"
                />
              </div>
            </div>

            <Button type="submit" disabled={savingGlobal}>
              {savingGlobal ? "Saving..." : "Save global settings"}
            </Button>
          </form>
        </CardContent>
      </Card>

      {/* Product Affiliate Links Table */}
      <Card>
        <CardHeader>
          <CardTitle>Product Affiliate Links</CardTitle>
        </CardHeader>
        <CardContent>
          {!data || data.products.length === 0 ? (
            <p className="py-8 text-center text-sm text-[var(--text-muted)]">
              No products available yet.
            </p>
          ) : (
            <div className="space-y-3">
              {data.products.map((prod) => {
                const state = edits[prod._id] ?? {
                  url: prod.affiliateUrl,
                  isActive: prod.isActive,
                };
                return (
                  <div
                    key={prod._id}
                    className="grid gap-3 rounded-xl border border-[var(--border-hairline)] p-3.5 lg:grid-cols-[1.2fr_2fr_auto_auto]"
                  >
                    <div className="min-w-0">
                      <Link
                        href={`/admin/products/${prod._id}/edit`}
                        className="block truncate text-sm font-medium hover:text-[var(--accent-primary)]"
                      >
                        {prod.name}
                      </Link>
                      <div className="mt-1 flex items-center gap-2 text-xs text-[var(--text-muted)]">
                        <Badge>{prod.status}</Badge>
                        {prod.affiliateUpdatedAt && (
                          <span>
                            Updated {formatDate(prod.affiliateUpdatedAt)}
                          </span>
                        )}
                      </div>
                    </div>

                    <Input
                      type="url"
                      value={state.url}
                      onChange={(e) =>
                        setEdits((prev) => ({
                          ...prev,
                          [prod._id]: { ...state, url: e.target.value },
                        }))
                      }
                      placeholder="https://www.amazon.in/dp/..."
                      aria-label={`Affiliate URL for ${prod.name}`}
                    />

                    <div className="flex items-center gap-2">
                      <Switch
                        checked={state.isActive}
                        onCheckedChange={(checked) =>
                          setEdits((prev) => ({
                            ...prev,
                            [prod._id]: { ...state, isActive: checked },
                          }))
                        }
                        aria-label={`Active toggle for ${prod.name}`}
                      />
                      <span className="text-xs text-[var(--text-muted)]">
                        {state.isActive ? "Active" : "Paused"}
                      </span>
                    </div>

                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      disabled={savingProductId === prod._id}
                      onClick={() => handleSaveProduct(prod._id)}
                    >
                      {savingProductId === prod._id ? "Saving..." : "Save"}
                    </Button>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

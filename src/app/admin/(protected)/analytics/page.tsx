"use client";

import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

interface AnalyticsData {
  configuration: {
    analyticsEnabled: boolean;
    gaMeasurementId: string;
    gaConfigured: boolean;
    firstPartyCountersEnabled: boolean;
  };
  databaseCounts: {
    publishedProducts: number;
    publishedCollections: number;
    publishedArticles: number;
  };
  firstPartyTotals: {
    views: number;
    affiliateClicks: number;
  };
  recentDailyRecords: Array<{
    date: string;
    resourceType: string;
    resourceId: string;
    label: string;
    views: number;
    affiliateClicks: number;
  }>;
}

export default function AdminAnalyticsPage() {
  const [data, setData] = useState<AnalyticsData | null>(null);
  const [analyticsEnabled, setAnalyticsEnabled] = useState(false);
  const [gaMeasurementId, setGaMeasurementId] = useState("");
  const [firstPartyCountersEnabled, setFirstPartyCountersEnabled] =
    useState(true);
  const [saving, setSaving] = useState(false);

  const loadData = useCallback(async () => {
    const res = await fetch("/api/admin/analytics");
    const json = await res.json();
    if (json.success) {
      const payload = json.data as AnalyticsData;
      setData(payload);
      setAnalyticsEnabled(payload.configuration.analyticsEnabled);
      setGaMeasurementId(payload.configuration.gaMeasurementId);
      setFirstPartyCountersEnabled(
        payload.configuration.firstPartyCountersEnabled
      );
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/admin/settings/analytics", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          analyticsEnabled,
          gaMeasurementId,
          firstPartyCountersEnabled,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        toast.error(json?.error?.message || "Failed to save analytics settings.");
        return;
      }
      toast.success("Analytics configuration saved.");
      await loadData();
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-serif text-3xl font-semibold">
          Analytics Preparation & Summary
        </h1>
        <p className="mt-1 text-sm text-[var(--text-muted)]">
          Configure optional Google Analytics 4 and review bounded daily first-party activity without storing sensitive personal data.
        </p>
      </div>

      {data && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          <Card>
            <CardContent className="pt-4">
              <p className="text-xs text-[var(--text-muted)]">GA4 status</p>
              <p className="mt-1 text-lg font-semibold">
                {data.configuration.gaConfigured ? "Configured" : "Not configured"}
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-4">
              <p className="text-xs text-[var(--text-muted)]">
                Published products
              </p>
              <p className="mt-1 font-serif text-2xl font-semibold">
                {data.databaseCounts.publishedProducts}
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-4">
              <p className="text-xs text-[var(--text-muted)]">
                Published guides
              </p>
              <p className="mt-1 font-serif text-2xl font-semibold">
                {data.databaseCounts.publishedArticles}
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-4">
              <p className="text-xs text-[var(--text-muted)]">
                Tracked views (bounded)
              </p>
              <p className="mt-1 font-serif text-2xl font-semibold">
                {data.firstPartyTotals.views}
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-4">
              <p className="text-xs text-[var(--text-muted)]">
                Outbound affiliate clicks
              </p>
              <p className="mt-1 font-serif text-2xl font-semibold">
                {data.firstPartyTotals.affiliateClicks}
              </p>
            </CardContent>
          </Card>
        </div>
      )}

      <Card>
        <CardHeader>
          <CardTitle>GA4 & Privacy Configuration</CardTitle>
          <CardDescription>
            If no GA4 Measurement ID is present, no external analytics script is loaded. Traffic sources, geographic insights, and conversion funnels require external GA4 configuration; actual commissions are always reported exclusively inside Amazon Associates Central.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSave} className="max-w-xl space-y-4">
            <div className="flex items-center justify-between rounded-xl border border-[var(--border-hairline)] p-3.5">
              <div>
                <p className="text-sm font-medium">Enable GA4 script loading</p>
                <p className="text-xs text-[var(--text-muted)]">
                  Only loads gtag.js when both enabled and Measurement ID is valid.
                </p>
              </div>
              <Switch
                checked={analyticsEnabled}
                onCheckedChange={setAnalyticsEnabled}
              />
            </div>

            <div>
              <Label htmlFor="ga-id">GA4 Measurement ID (optional)</Label>
              <Input
                id="ga-id"
                value={gaMeasurementId}
                onChange={(e) => setGaMeasurementId(e.target.value)}
                placeholder="G-XXXXXXXXXX"
                className="mt-1.5"
              />
            </div>

            <div className="flex items-center justify-between rounded-xl border border-[var(--border-hairline)] p-3.5">
              <div>
                <p className="text-sm font-medium">
                  Bounded daily first-party counters
                </p>
                <p className="text-xs text-[var(--text-muted)]">
                  Aggregates daily product view and outbound click counts without storing visitor IPs or PII.
                </p>
              </div>
              <Switch
                checked={firstPartyCountersEnabled}
                onCheckedChange={setFirstPartyCountersEnabled}
              />
            </div>

            <Button type="submit" disabled={saving}>
              {saving ? "Saving..." : "Save analytics settings"}
            </Button>
          </form>
        </CardContent>
      </Card>

      {data && data.recentDailyRecords.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Recent Daily Aggregates</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-[var(--border-hairline)] text-xs text-[var(--text-muted)]">
                    <th className="py-2 pr-4">Date</th>
                    <th className="py-2 pr-4">Type</th>
                    <th className="py-2 pr-4">Item</th>
                    <th className="py-2 pr-4">Views</th>
                    <th className="py-2">Outbound Clicks</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-hairline)]">
                  {data.recentDailyRecords.map((row, idx) => (
                    <tr key={`${row.date}-${row.resourceId}-${idx}`}>
                      <td className="py-2.5 pr-4 text-xs">{row.date}</td>
                      <td className="py-2.5 pr-4 text-xs">{row.resourceType}</td>
                      <td className="py-2.5 pr-4 font-medium">{row.label}</td>
                      <td className="py-2.5 pr-4">{row.views}</td>
                      <td className="py-2.5">{row.affiliateClicks}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

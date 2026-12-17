"use client";

import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { ImageIcon, Plus, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { MediaPickerDialog } from "@/components/admin/media-picker-dialog";
import type { SerializedSiteSettings } from "@/modules/settings/service";
import type { SerializedCategory } from "@/modules/categories/service";

export default function AdminSettingsPage() {
  const [settings, setSettings] = useState<SerializedSiteSettings | null>(null);
  const [categories, setCategories] = useState<SerializedCategory[]>([]);
  const [saving, setSaving] = useState(false);
  const [mediaTarget, setMediaTarget] = useState<
    "logo" | "favicon" | "social" | null
  >(null);

  const loadAll = useCallback(async () => {
    const [setRes, catRes] = await Promise.all([
      fetch("/api/admin/settings"),
      fetch("/api/admin/categories?pageSize=50"),
    ]);
    const setJson = await setRes.json();
    const catJson = await catRes.json();
    if (setJson.success) setSettings(setJson.data);
    if (catJson.success) setCategories(catJson.data);
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!settings) return;
    setSaving(true);
    try {
      const res = await fetch("/api/admin/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          siteName: settings.siteName,
          siteTagline: settings.siteTagline,
          siteDescription: settings.siteDescription,
          logoId: settings.logoId,
          faviconId: settings.faviconId,
          contactEmail: settings.contactEmail,
          copyrightText: settings.copyrightText,
          socialLinks: settings.socialLinks,
          navigationSettings: settings.navigationSettings,
          seoDefaults: {
            title: settings.seoDefaults.title,
            description: settings.seoDefaults.description,
            socialImageId: settings.seoDefaults.socialImageId,
            canonicalBaseUrl: settings.seoDefaults.canonicalBaseUrl,
          },
          legalContent: settings.legalContent,
          legalReviewedAt: settings.legalReviewedAt
            ? settings.legalReviewedAt.slice(0, 10)
            : null,
          featureFlags: settings.featureFlags,
          version: settings.version,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        toast.error(json?.error?.message || "Failed to save settings.");
        return;
      }
      setSettings(json.data);
      toast.success("Website settings saved and applied immediately.");
    } finally {
      setSaving(false);
    }
  }

  if (!settings) {
    return (
      <div className="space-y-4">
        {Array.from({ length: 3 }).map((_, i) => (
          <div
            key={i}
            className="h-36 animate-pulse rounded-xl bg-[var(--bg-surface)]"
          />
        ))}
      </div>
    );
  }

  function toggleNavCategory(catId: string) {
    if (!settings) return;
    const current = settings.navigationSettings.visibleCategoryIds;
    const next = current.includes(catId)
      ? current.filter((id) => id !== catId)
      : [...current, catId];
    setSettings({
      ...settings,
      navigationSettings: {
        ...settings.navigationSettings,
        visibleCategoryIds: next,
      },
    });
  }

  return (
    <form onSubmit={handleSave} className="max-w-4xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-serif text-3xl font-semibold">Website Settings</h1>
          <p className="mt-1 text-sm text-[var(--text-muted)]">
            Configure brand identity, social links, navigation, SEO defaults, feature flags, and legal pages.
          </p>
        </div>
        <Button type="submit" disabled={saving}>
          {saving ? "Saving..." : "Save all settings"}
        </Button>
      </div>

      {/* General & Branding */}
      <Card>
        <CardHeader>
          <CardTitle>General & Branding</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <Label htmlFor="set-name">Website name</Label>
              <Input
                id="set-name"
                value={settings.siteName}
                onChange={(e) =>
                  setSettings({ ...settings, siteName: e.target.value })
                }
                required
                className="mt-1.5"
              />
            </div>
            <div>
              <Label htmlFor="set-email">Contact email</Label>
              <Input
                id="set-email"
                type="email"
                value={settings.contactEmail}
                onChange={(e) =>
                  setSettings({ ...settings, contactEmail: e.target.value })
                }
                required
                className="mt-1.5"
              />
            </div>
          </div>

          <div>
            <Label htmlFor="set-tagline">Tagline</Label>
            <Input
              id="set-tagline"
              value={settings.siteTagline}
              onChange={(e) =>
                setSettings({ ...settings, siteTagline: e.target.value })
              }
              className="mt-1.5"
            />
          </div>

          <div>
            <Label htmlFor="set-desc">Brand description</Label>
            <Textarea
              id="set-desc"
              value={settings.siteDescription}
              onChange={(e) =>
                setSettings({ ...settings, siteDescription: e.target.value })
              }
              className="mt-1.5"
            />
          </div>

          <div>
            <Label htmlFor="set-copy">Copyright text (supports {"{year}"})</Label>
            <Input
              id="set-copy"
              value={settings.copyrightText}
              onChange={(e) =>
                setSettings({ ...settings, copyrightText: e.target.value })
              }
              className="mt-1.5"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <Label>Brand logo</Label>
              <div className="mt-1.5 flex items-center gap-3">
                {settings.logoId ? (
                  <div className="relative h-14 w-14 overflow-hidden rounded-lg border">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={`/api/media/${settings.logoId}`}
                      alt="Logo"
                      className="h-full w-full object-contain"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setSettings({ ...settings, logoId: null, logoUrl: null })
                      }
                      className="absolute right-0.5 top-0.5 rounded-full bg-black/60 p-0.5 text-white"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </div>
                ) : (
                  <div className="flex h-14 w-14 items-center justify-center rounded-lg border border-dashed text-[var(--text-muted)]">
                    <ImageIcon className="h-5 w-5" />
                  </div>
                )}
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setMediaTarget("logo")}
                >
                  Choose logo
                </Button>
              </div>
            </div>

            <div>
              <Label>Favicon</Label>
              <div className="mt-1.5 flex items-center gap-3">
                {settings.faviconId ? (
                  <div className="relative h-14 w-14 overflow-hidden rounded-lg border">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={`/api/media/${settings.faviconId}`}
                      alt="Favicon"
                      className="h-full w-full object-contain"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setSettings({
                          ...settings,
                          faviconId: null,
                          faviconUrl: null,
                        })
                      }
                      className="absolute right-0.5 top-0.5 rounded-full bg-black/60 p-0.5 text-white"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </div>
                ) : (
                  <div className="flex h-14 w-14 items-center justify-center rounded-lg border border-dashed text-[var(--text-muted)]">
                    <ImageIcon className="h-5 w-5" />
                  </div>
                )}
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setMediaTarget("favicon")}
                >
                  Choose favicon
                </Button>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Social Links */}
      <Card>
        <CardHeader>
          <CardTitle>Social Profiles</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          <div>
            <Label>Pinterest URL</Label>
            <Input
              type="url"
              value={settings.socialLinks.pinterest}
              onChange={(e) =>
                setSettings({
                  ...settings,
                  socialLinks: {
                    ...settings.socialLinks,
                    pinterest: e.target.value,
                  },
                })
              }
              placeholder="https://www.pinterest.com/..."
              className="mt-1.5"
            />
          </div>
          <div>
            <Label>Instagram URL</Label>
            <Input
              type="url"
              value={settings.socialLinks.instagram}
              onChange={(e) =>
                setSettings({
                  ...settings,
                  socialLinks: {
                    ...settings.socialLinks,
                    instagram: e.target.value,
                  },
                })
              }
              placeholder="https://www.instagram.com/..."
              className="mt-1.5"
            />
          </div>
          <div>
            <Label>YouTube URL</Label>
            <Input
              type="url"
              value={settings.socialLinks.youtube}
              onChange={(e) =>
                setSettings({
                  ...settings,
                  socialLinks: {
                    ...settings.socialLinks,
                    youtube: e.target.value,
                  },
                })
              }
              className="mt-1.5"
            />
          </div>
          <div>
            <Label>X (Twitter) URL</Label>
            <Input
              type="url"
              value={settings.socialLinks.x}
              onChange={(e) =>
                setSettings({
                  ...settings,
                  socialLinks: { ...settings.socialLinks, x: e.target.value },
                })
              }
              className="mt-1.5"
            />
          </div>
        </CardContent>
      </Card>

      {/* Navigation & Feature Flags */}
      <Card>
        <CardHeader>
          <CardTitle>Navigation & Optional Homepage Sections</CardTitle>
        </CardHeader>
        <CardContent className="space-y-5">
          <div>
            <Label>Visible header categories (leave all unchecked to show all nav-enabled categories)</Label>
            <div className="mt-2 flex flex-wrap gap-2">
              {categories.map((cat) => (
                <label
                  key={cat._id}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] px-2.5 py-1 text-xs"
                >
                  <input
                    type="checkbox"
                    checked={settings.navigationSettings.visibleCategoryIds.includes(
                      cat._id
                    )}
                    onChange={() => toggleNavCategory(cat._id)}
                  />
                  {cat.name}
                </label>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label>Custom footer links</Label>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() =>
                  setSettings({
                    ...settings,
                    navigationSettings: {
                      ...settings.navigationSettings,
                      footerLinks: [
                        ...settings.navigationSettings.footerLinks,
                        { label: "", href: "/" },
                      ],
                    },
                  })
                }
              >
                <Plus className="h-3.5 w-3.5" /> Add link
              </Button>
            </div>
            {settings.navigationSettings.footerLinks.map((link, idx) => (
              <div key={idx} className="grid grid-cols-[1fr_1fr_auto] gap-2">
                <Input
                  value={link.label}
                  placeholder="Label"
                  onChange={(e) => {
                    const next = [...settings.navigationSettings.footerLinks];
                    next[idx] = { ...next[idx], label: e.target.value };
                    setSettings({
                      ...settings,
                      navigationSettings: {
                        ...settings.navigationSettings,
                        footerLinks: next,
                      },
                    });
                  }}
                />
                <Input
                  value={link.href}
                  placeholder="/products"
                  onChange={(e) => {
                    const next = [...settings.navigationSettings.footerLinks];
                    next[idx] = { ...next[idx], href: e.target.value };
                    setSettings({
                      ...settings,
                      navigationSettings: {
                        ...settings.navigationSettings,
                        footerLinks: next,
                      },
                    });
                  }}
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  onClick={() => {
                    const next = settings.navigationSettings.footerLinks.filter(
                      (_, i) => i !== idx
                    );
                    setSettings({
                      ...settings,
                      navigationSettings: {
                        ...settings.navigationSettings,
                        footerLinks: next,
                      },
                    });
                  }}
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>
            ))}
          </div>

          <div className="space-y-3 border-t border-[var(--border-hairline)] pt-4">
            <div className="flex items-center justify-between">
              <Label>Show Trending Picks section on homepage</Label>
              <Switch
                checked={settings.featureFlags.showTrendingSection}
                onCheckedChange={(v) =>
                  setSettings({
                    ...settings,
                    featureFlags: {
                      ...settings.featureFlags,
                      showTrendingSection: v,
                    },
                  })
                }
              />
            </div>
            <div className="flex items-center justify-between">
              <Label>Show Buying Guides section on homepage</Label>
              <Switch
                checked={settings.featureFlags.showBuyingGuides}
                onCheckedChange={(v) =>
                  setSettings({
                    ...settings,
                    featureFlags: {
                      ...settings.featureFlags,
                      showBuyingGuides: v,
                    },
                  })
                }
              />
            </div>
            <div className="flex items-center justify-between">
              <Label>Show Trust & Methodology section on homepage</Label>
              <Switch
                checked={settings.featureFlags.showTrustSection}
                onCheckedChange={(v) =>
                  setSettings({
                    ...settings,
                    featureFlags: {
                      ...settings.featureFlags,
                      showTrustSection: v,
                    },
                  })
                }
              />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* SEO Defaults */}
      <Card>
        <CardHeader>
          <CardTitle>Default SEO Metadata</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <Label>Default SEO title</Label>
            <Input
              value={settings.seoDefaults.title}
              onChange={(e) =>
                setSettings({
                  ...settings,
                  seoDefaults: { ...settings.seoDefaults, title: e.target.value },
                })
              }
              className="mt-1.5"
            />
          </div>
          <div>
            <Label>Default SEO description</Label>
            <Textarea
              value={settings.seoDefaults.description}
              onChange={(e) =>
                setSettings({
                  ...settings,
                  seoDefaults: {
                    ...settings.seoDefaults,
                    description: e.target.value,
                  },
                })
              }
              className="mt-1.5"
            />
          </div>
          <div>
            <Label>Canonical base URL</Label>
            <Input
              type="url"
              value={settings.seoDefaults.canonicalBaseUrl}
              onChange={(e) =>
                setSettings({
                  ...settings,
                  seoDefaults: {
                    ...settings.seoDefaults,
                    canonicalBaseUrl: e.target.value,
                  },
                })
              }
              className="mt-1.5"
            />
          </div>
        </CardContent>
      </Card>

      {/* Legal Content */}
      <Card>
        <CardHeader>
          <CardTitle>Trust & Legal Pages Content (HTML)</CardTitle>
          <CardDescription>
            Template legal pages are provided for initial setup. Website owners must review and finalize all legal policies before public launch.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="max-w-xs">
            <Label htmlFor="set-legal-reviewed">Legal review date</Label>
            <Input
              id="set-legal-reviewed"
              type="date"
              value={
                settings.legalReviewedAt
                  ? settings.legalReviewedAt.slice(0, 10)
                  : ""
              }
              onChange={(e) =>
                setSettings({
                  ...settings,
                  legalReviewedAt: e.target.value || null,
                })
              }
              className="mt-1.5"
            />
            <p className="mt-1 text-[11px] text-[var(--text-muted)]">
              Record when a human last reviewed the trust and legal pages.
            </p>
          </div>
          <div>
            <Label>About page content</Label>
            <Textarea
              value={settings.legalContent.about}
              onChange={(e) =>
                setSettings({
                  ...settings,
                  legalContent: { ...settings.legalContent, about: e.target.value },
                })
              }
              className="mt-1.5 min-h-[110px] font-mono text-xs"
            />
          </div>
          <div>
            <Label>Contact page content</Label>
            <Textarea
              value={settings.legalContent.contact}
              onChange={(e) =>
                setSettings({
                  ...settings,
                  legalContent: {
                    ...settings.legalContent,
                    contact: e.target.value,
                  },
                })
              }
              className="mt-1.5 min-h-[90px] font-mono text-xs"
            />
          </div>
          <div>
            <Label>Affiliate disclosure page content</Label>
            <Textarea
              value={settings.legalContent.affiliateDisclosure}
              onChange={(e) =>
                setSettings({
                  ...settings,
                  legalContent: {
                    ...settings.legalContent,
                    affiliateDisclosure: e.target.value,
                  },
                })
              }
              className="mt-1.5 min-h-[90px] font-mono text-xs"
            />
          </div>
          <div>
            <Label>Privacy policy content</Label>
            <Textarea
              value={settings.legalContent.privacyPolicy}
              onChange={(e) =>
                setSettings({
                  ...settings,
                  legalContent: {
                    ...settings.legalContent,
                    privacyPolicy: e.target.value,
                  },
                })
              }
              className="mt-1.5 min-h-[110px] font-mono text-xs"
            />
          </div>
          <div>
            <Label>Terms and conditions content</Label>
            <Textarea
              value={settings.legalContent.termsAndConditions}
              onChange={(e) =>
                setSettings({
                  ...settings,
                  legalContent: {
                    ...settings.legalContent,
                    termsAndConditions: e.target.value,
                  },
                })
              }
              className="mt-1.5 min-h-[110px] font-mono text-xs"
            />
          </div>
          <div>
            <Label>Editorial methodology page content</Label>
            <Textarea
              value={settings.legalContent.methodology}
              onChange={(e) =>
                setSettings({
                  ...settings,
                  legalContent: {
                    ...settings.legalContent,
                    methodology: e.target.value,
                  },
                })
              }
              className="mt-1.5 min-h-[110px] font-mono text-xs"
            />
          </div>
        </CardContent>
      </Card>

      <div className="flex justify-end">
        <Button type="submit" disabled={saving}>
          {saving ? "Saving..." : "Save all settings"}
        </Button>
      </div>

      <MediaPickerDialog
        open={mediaTarget !== null}
        onOpenChange={(open) => !open && setMediaTarget(null)}
        title="Select branding image"
        onSelect={(media) => {
          if (mediaTarget === "logo") {
            setSettings({
              ...settings,
              logoId: media._id,
              logoUrl: media.url,
            });
          } else if (mediaTarget === "favicon") {
            setSettings({
              ...settings,
              faviconId: media._id,
              faviconUrl: media.url,
            });
          } else if (mediaTarget === "social") {
            setSettings({
              ...settings,
              seoDefaults: {
                ...settings.seoDefaults,
                socialImageId: media._id,
                socialImageUrl: media.url,
              },
            });
          }
          setMediaTarget(null);
        }}
      />
    </form>
  );
}

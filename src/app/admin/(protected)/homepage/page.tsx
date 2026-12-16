"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { ArrowUp, ArrowDown, ExternalLink, ImageIcon, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { MediaPickerDialog } from "@/components/admin/media-picker-dialog";
import type { SerializedHomepageSection } from "@/modules/settings/service";

interface PickerData {
  products: Array<{ id: string; label: string; status: string }>;
  categories: Array<{ id: string; label: string; isActive: boolean }>;
  collections: Array<{ id: string; label: string; status: string }>;
  articles: Array<{ id: string; label: string; status: string }>;
}

export default function AdminHomepagePage() {
  const [sections, setSections] = useState<SerializedHomepageSection[]>([]);
  const [pickers, setPickers] = useState<PickerData>({
    products: [],
    categories: [],
    collections: [],
    articles: [],
  });
  const [version, setVersion] = useState<number>(1);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [mediaTargetIdx, setMediaTargetIdx] = useState<number | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/homepage");
      const json = await res.json();
      if (json.success) {
        setSections(json.data.homepageSections || []);
        setVersion(json.data.version ?? 1);
        setPickers(json.data.pickers);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  function updateSection(
    idx: number,
    patch: Partial<SerializedHomepageSection>
  ) {
    setSections((prev) =>
      prev.map((sec, i) => (i === idx ? { ...sec, ...patch } : sec))
    );
  }

  function moveSection(idx: number, delta: -1 | 1) {
    const nextIdx = idx + delta;
    if (nextIdx < 0 || nextIdx >= sections.length) return;
    const copy = [...sections];
    const [moved] = copy.splice(idx, 1);
    copy.splice(nextIdx, 0, moved);
    setSections(copy.map((s, i) => ({ ...s, displayOrder: i })));
  }

  function toggleSelection(
    idx: number,
    field:
      | "selectedProductIds"
      | "selectedCategoryIds"
      | "selectedCollectionIds"
      | "selectedArticleIds",
    id: string
  ) {
    const current = sections[idx][field];
    const next = current.includes(id)
      ? current.filter((item) => item !== id)
      : [...current, id];
    updateSection(idx, { [field]: next });
  }

  async function handleSave() {
    setSaving(true);
    try {
      const payload = {
        homepageSections: sections.map((s, idx) => ({
          ...s,
          displayOrder: idx,
        })),
        version,
      };
      const res = await fetch("/api/admin/homepage", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        toast.error(json?.error?.message || "Failed to save homepage.");
        return;
      }
      setVersion(json.data.version);
      toast.success("Homepage layout saved and live on public website.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-serif text-3xl font-semibold">Homepage Manager</h1>
          <p className="mt-1 text-sm text-[var(--text-muted)]">
            Enable, disable, reorder, and customize homepage sections without editing source code.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Link
            href="/"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-3.5 py-2 text-sm font-medium hover:bg-[var(--bg-surface)]"
          >
            <ExternalLink className="h-4 w-4" /> Preview homepage
          </Link>
          <Button onClick={handleSave} disabled={saving || loading}>
            {saving ? "Saving..." : "Save changes"}
          </Button>
        </div>
      </div>

      {loading ? (
        <div className="space-y-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div
              key={i}
              className="h-32 animate-pulse rounded-xl bg-[var(--bg-surface)]"
            />
          ))}
        </div>
      ) : (
        <div className="space-y-4">
          {sections.map((sec, idx) => (
            <Card key={sec.id}>
              <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-3 border-b border-[var(--border-hairline)] pb-4">
                <div className="flex items-center gap-3">
                  <Switch
                    checked={sec.enabled}
                    onCheckedChange={(val) =>
                      updateSection(idx, { enabled: val })
                    }
                    aria-label={`Toggle ${sec.type}`}
                  />
                  <div>
                    <CardTitle className="text-base">
                      {sec.type.replace(/_/g, " ")}
                    </CardTitle>
                    <p className="text-xs text-[var(--text-muted)]">
                      Order #{idx + 1} · {sec.enabled ? "Visible" : "Hidden"}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-1">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={idx === 0}
                    onClick={() => moveSection(idx, -1)}
                    aria-label="Move section up"
                  >
                    <ArrowUp className="h-4 w-4" />
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={idx === sections.length - 1}
                    onClick={() => moveSection(idx, 1)}
                    aria-label="Move section down"
                  >
                    <ArrowDown className="h-4 w-4" />
                  </Button>
                </div>
              </CardHeader>

              <CardContent className="space-y-4 pt-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <Label>Heading</Label>
                    <Input
                      value={sec.heading}
                      onChange={(e) =>
                        updateSection(idx, { heading: e.target.value })
                      }
                      className="mt-1"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <Label>CTA text</Label>
                      <Input
                        value={sec.ctaText}
                        onChange={(e) =>
                          updateSection(idx, { ctaText: e.target.value })
                        }
                        className="mt-1"
                      />
                    </div>
                    <div>
                      <Label>CTA link</Label>
                      <Input
                        value={sec.ctaHref}
                        onChange={(e) =>
                          updateSection(idx, { ctaHref: e.target.value })
                        }
                        className="mt-1"
                      />
                    </div>
                  </div>
                </div>

                <div>
                  <Label>Description</Label>
                  <Textarea
                    value={sec.description}
                    onChange={(e) =>
                      updateSection(idx, { description: e.target.value })
                    }
                    className="mt-1 min-h-[70px]"
                  />
                </div>

                {sec.type === "HERO" && (
                  <div className="grid gap-4 sm:grid-cols-3">
                    <div>
                      <Label>Hero image</Label>
                      <div className="mt-1.5 flex items-center gap-3">
                        {sec.imageId ? (
                          <div className="relative h-16 w-24 overflow-hidden rounded-lg border">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={`/api/media/${sec.imageId}`}
                              alt="Hero"
                              className="h-full w-full object-cover"
                            />
                            <button
                              type="button"
                              onClick={() =>
                                updateSection(idx, {
                                  imageId: null,
                                  imageUrl: null,
                                })
                              }
                              className="absolute right-1 top-1 rounded-full bg-black/60 p-0.5 text-white"
                            >
                              <X className="h-3 w-3" />
                            </button>
                          </div>
                        ) : (
                          <div className="flex h-16 w-24 items-center justify-center rounded-lg border border-dashed text-[var(--text-muted)]">
                            <ImageIcon className="h-5 w-5" />
                          </div>
                        )}
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => setMediaTargetIdx(idx)}
                        >
                          Select hero image
                        </Button>
                      </div>
                    </div>
                    <div>
                      <Label>Secondary CTA text</Label>
                      <Input
                        value={sec.secondaryCtaText}
                        onChange={(e) =>
                          updateSection(idx, {
                            secondaryCtaText: e.target.value,
                          })
                        }
                        className="mt-1"
                      />
                    </div>
                    <div>
                      <Label>Secondary CTA link</Label>
                      <Input
                        value={sec.secondaryCtaHref}
                        onChange={(e) =>
                          updateSection(idx, {
                            secondaryCtaHref: e.target.value,
                          })
                        }
                        className="mt-1"
                      />
                    </div>
                  </div>
                )}

                {sec.type === "FEATURED_CATEGORIES" &&
                  pickers.categories.length > 0 && (
                    <div>
                      <Label className="text-xs text-[var(--text-muted)]">
                        Optional specific categories (leave unchecked to show all featured categories):
                      </Label>
                      <div className="mt-1.5 flex flex-wrap gap-2">
                        {pickers.categories.map((cat) => (
                          <label
                            key={cat.id}
                            className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] px-2.5 py-1 text-xs"
                          >
                            <input
                              type="checkbox"
                              checked={sec.selectedCategoryIds.includes(cat.id)}
                              onChange={() =>
                                toggleSelection(idx, "selectedCategoryIds", cat.id)
                              }
                            />
                            {cat.label}
                          </label>
                        ))}
                      </div>
                    </div>
                  )}

                {sec.type === "FEATURED_COLLECTIONS" &&
                  pickers.collections.length > 0 && (
                    <div>
                      <Label className="text-xs text-[var(--text-muted)]">
                        Optional specific collections:
                      </Label>
                      <div className="mt-1.5 flex flex-wrap gap-2">
                        {pickers.collections.map((col) => (
                          <label
                            key={col.id}
                            className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] px-2.5 py-1 text-xs"
                          >
                            <input
                              type="checkbox"
                              checked={sec.selectedCollectionIds.includes(col.id)}
                              onChange={() =>
                                toggleSelection(
                                  idx,
                                  "selectedCollectionIds",
                                  col.id
                                )
                              }
                            />
                            {col.label}
                          </label>
                        ))}
                      </div>
                    </div>
                  )}

                {(sec.type === "FEATURED_PRODUCTS" ||
                  sec.type === "TRENDING_PRODUCTS") &&
                  pickers.products.length > 0 && (
                    <div>
                      <Label className="text-xs text-[var(--text-muted)]">
                        Optional manually pinned products:
                      </Label>
                      <div className="mt-1.5 flex max-h-36 flex-wrap gap-2 overflow-y-auto">
                        {pickers.products.map((prod) => (
                          <label
                            key={prod.id}
                            className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] px-2.5 py-1 text-xs"
                          >
                            <input
                              type="checkbox"
                              checked={sec.selectedProductIds.includes(prod.id)}
                              onChange={() =>
                                toggleSelection(idx, "selectedProductIds", prod.id)
                              }
                            />
                            {prod.label}
                          </label>
                        ))}
                      </div>
                    </div>
                  )}

                {sec.type === "BUYING_GUIDES" &&
                  pickers.articles.length > 0 && (
                    <div>
                      <Label className="text-xs text-[var(--text-muted)]">
                        Optional pinned buying guides:
                      </Label>
                      <div className="mt-1.5 flex flex-wrap gap-2">
                        {pickers.articles.map((art) => (
                          <label
                            key={art.id}
                            className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] px-2.5 py-1 text-xs"
                          >
                            <input
                              type="checkbox"
                              checked={sec.selectedArticleIds.includes(art.id)}
                              onChange={() =>
                                toggleSelection(idx, "selectedArticleIds", art.id)
                              }
                            />
                            {art.label}
                          </label>
                        ))}
                      </div>
                    </div>
                  )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <MediaPickerDialog
        open={mediaTargetIdx !== null}
        onOpenChange={(open) => !open && setMediaTargetIdx(null)}
        variant="editorial"
        title="Choose hero image"
        onSelect={(media) => {
          if (mediaTargetIdx !== null) {
            updateSection(mediaTargetIdx, {
              imageId: media._id,
              imageUrl: media.url,
            });
          }
          setMediaTargetIdx(null);
        }}
      />
    </div>
  );
}

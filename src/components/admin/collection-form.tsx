"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  ImageIcon,
  X,
  Plus,
  ArrowUp,
  ArrowDown,
  Search,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { MediaPickerDialog } from "@/components/admin/media-picker-dialog";
import { slugify } from "@/lib/utils";
import type { SerializedCollection } from "@/modules/collections/service";

export interface CollectionProductOption {
  id: string;
  label: string;
  slug: string;
  status: string;
}

export function CollectionForm({
  initial,
  availableProducts,
}: {
  initial?: SerializedCollection;
  availableProducts: CollectionProductOption[];
}) {
  const router = useRouter();
  const isEdit = Boolean(initial);

  const [title, setTitle] = useState(initial?.title ?? "");
  const [slug, setSlug] = useState(initial?.slug ?? "");
  const [slugTouched, setSlugTouched] = useState(Boolean(initial));
  const [description, setDescription] = useState(initial?.description ?? "");
  const [coverImageId, setCoverImageId] = useState<string | null>(
    initial?.coverImageId ?? null
  );
  const [productIds, setProductIds] = useState<string[]>(
    initial?.productIds ?? []
  );
  const [featured, setFeatured] = useState(initial?.featured ?? false);
  const [displayOrder, setDisplayOrder] = useState(initial?.displayOrder ?? 0);
  const [seoTitle, setSeoTitle] = useState(initial?.seo.title ?? "");
  const [seoDescription, setSeoDescription] = useState(
    initial?.seo.description ?? ""
  );
  const [version] = useState(initial?.version ?? 1);

  const [productSearch, setProductSearch] = useState("");
  const [mediaOpen, setMediaOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  const productMap = new Map(availableProducts.map((p) => [p.id, p]));
  const filteredPool = availableProducts.filter(
    (p) =>
      !productIds.includes(p.id) &&
      p.label.toLowerCase().includes(productSearch.toLowerCase())
  );

  function moveProduct(index: number, delta: -1 | 1) {
    const nextIdx = index + delta;
    if (nextIdx < 0 || nextIdx >= productIds.length) return;
    const copy = [...productIds];
    const [item] = copy.splice(index, 1);
    copy.splice(nextIdx, 0, item);
    setProductIds(copy);
  }

  async function saveWithStatus(status: "DRAFT" | "PUBLISHED") {
    setSaving(true);
    try {
      const res = await fetch(
        isEdit
          ? `/api/admin/collections/${initial!._id}`
          : "/api/admin/collections",
        {
          method: isEdit ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            title,
            slug: slug || slugify(title),
            description,
            coverImageId,
            productIds,
            featured,
            displayOrder: Number(displayOrder) || 0,
            status,
            seo: { title: seoTitle, description: seoDescription },
            ...(isEdit ? { version } : {}),
          }),
        }
      );
      const json = await res.json();
      if (!res.ok || !json.success) {
        toast.error(json?.error?.message || "Failed to save collection.");
        return;
      }
      toast.success(
        status === "PUBLISHED" ? "Collection published." : "Collection saved as draft."
      );
      router.push("/admin/collections");
      router.refresh();
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-3">
      <div className="space-y-6 lg:col-span-2">
        <Card>
          <CardHeader>
            <CardTitle>Collection Information</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <Label htmlFor="col-title">Collection title *</Label>
                <Input
                  id="col-title"
                  value={title}
                  onChange={(e) => {
                    const val = e.target.value;
                    setTitle(val);
                    if (!slugTouched) setSlug(slugify(val));
                  }}
                  placeholder="e.g. Dream Desk Setup"
                  className="mt-1.5"
                />
              </div>
              <div>
                <Label htmlFor="col-slug">URL slug *</Label>
                <Input
                  id="col-slug"
                  value={slug}
                  onChange={(e) => {
                    setSlugTouched(true);
                    setSlug(slugify(e.target.value));
                  }}
                  placeholder="dream-desk-setup"
                  className="mt-1.5"
                />
              </div>
            </div>

            <div>
              <Label htmlFor="col-desc">Description</Label>
              <Textarea
                id="col-desc"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Introduce why these products belong together..."
                className="mt-1.5"
              />
            </div>
          </CardContent>
        </Card>

        {/* Ordered Product Selection */}
        <Card>
          <CardHeader>
            <CardTitle>
              Curated Products ({productIds.length} selected)
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {productIds.length > 0 && (
              <div className="space-y-2">
                <p className="text-xs font-medium text-[var(--text-muted)]">
                  Selected order (only published products appear publicly):
                </p>
                {productIds.map((pid, idx) => {
                  const item = productMap.get(pid);
                  return (
                    <div
                      key={pid}
                      className="flex items-center justify-between gap-3 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 py-2 text-sm"
                    >
                      <div className="min-w-0">
                        <span className="mr-2 text-xs text-[var(--text-muted)]">
                          {idx + 1}.
                        </span>
                        <span className="font-medium">
                          {item?.label || pid}
                        </span>
                        {item && item.status !== "PUBLISHED" && (
                          <span className="ml-2 text-xs text-[#7c4b15]">
                            ({item.status})
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => moveProduct(idx, -1)}
                          disabled={idx === 0}
                          aria-label="Move product up"
                          className="rounded p-1 hover:bg-[var(--bg-surface)] disabled:opacity-30"
                        >
                          <ArrowUp className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => moveProduct(idx, 1)}
                          disabled={idx === productIds.length - 1}
                          aria-label="Move product down"
                          className="rounded p-1 hover:bg-[var(--bg-surface)] disabled:opacity-30"
                        >
                          <ArrowDown className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setProductIds(productIds.filter((id) => id !== pid))
                          }
                          aria-label="Remove product"
                          className="rounded p-1 text-[#b43c32] hover:bg-[var(--bg-surface)]"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            <div className="space-y-2 border-t border-[var(--border-hairline)] pt-4">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
                <Input
                  value={productSearch}
                  onChange={(e) => setProductSearch(e.target.value)}
                  placeholder="Search products to add to this collection..."
                  className="pl-9"
                />
              </div>
              <div className="max-h-56 space-y-1 overflow-y-auto rounded-lg border border-[var(--border-hairline)] p-2">
                {filteredPool.length === 0 ? (
                  <p className="py-4 text-center text-xs text-[var(--text-muted)]">
                    No available products match.
                  </p>
                ) : (
                  filteredPool.map((prod) => (
                    <button
                      key={prod.id}
                      type="button"
                      onClick={() => setProductIds([...productIds, prod.id])}
                      className="flex w-full items-center justify-between rounded-md px-2.5 py-1.5 text-left text-sm hover:bg-[var(--bg-surface)]"
                    >
                      <span className="truncate">
                        {prod.label}{" "}
                        <span className="text-xs text-[var(--text-muted)]">
                          ({prod.status})
                        </span>
                      </span>
                      <Plus className="h-4 w-4 shrink-0 text-[var(--accent-primary)]" />
                    </button>
                  ))
                )}
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>SEO</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label htmlFor="col-seo-title">SEO title</Label>
              <Input
                id="col-seo-title"
                value={seoTitle}
                onChange={(e) => setSeoTitle(e.target.value)}
                className="mt-1.5"
              />
            </div>
            <div>
              <Label htmlFor="col-seo-desc">SEO description</Label>
              <Textarea
                id="col-seo-desc"
                value={seoDescription}
                onChange={(e) => setSeoDescription(e.target.value)}
                className="mt-1.5"
              />
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle>Publish</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-2">
            <Button
              type="button"
              disabled={saving}
              onClick={() => saveWithStatus("PUBLISHED")}
            >
              {saving ? "Saving..." : "Publish collection"}
            </Button>
            <Button
              type="button"
              variant="secondary"
              disabled={saving}
              onClick={() => saveWithStatus("DRAFT")}
            >
              Save as draft
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={() => router.push("/admin/collections")}
            >
              Cancel
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Cover Image</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {coverImageId ? (
              <div className="relative aspect-[4/3] overflow-hidden rounded-xl border border-[var(--border-hairline)]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={`/api/media/${coverImageId}`}
                  alt={title || "Collection cover"}
                  className="h-full w-full object-cover"
                />
                <button
                  type="button"
                  onClick={() => setCoverImageId(null)}
                  className="absolute right-2 top-2 rounded-full bg-black/65 p-1 text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            ) : (
              <div className="flex aspect-[4/3] flex-col items-center justify-center rounded-xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-surface)]/40 text-xs text-[var(--text-muted)]">
                <ImageIcon className="mb-1 h-6 w-6" />
                No cover image
              </div>
            )}
            <Button
              type="button"
              variant="outline"
              className="w-full"
              onClick={() => setMediaOpen(true)}
            >
              Select cover image
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Display</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex items-center justify-between">
              <Label>Featured collection</Label>
              <Switch checked={featured} onCheckedChange={setFeatured} />
            </div>
            <div>
              <Label htmlFor="col-order">Display order</Label>
              <Input
                id="col-order"
                type="number"
                min={0}
                value={displayOrder}
                onChange={(e) => setDisplayOrder(Number(e.target.value))}
                className="mt-1.5"
              />
            </div>
          </CardContent>
        </Card>
      </div>

      <MediaPickerDialog
        open={mediaOpen}
        onOpenChange={setMediaOpen}
        variant="editorial"
        title="Select collection cover image"
        onSelect={(m) => setCoverImageId(m._id)}
      />
    </div>
  );
}

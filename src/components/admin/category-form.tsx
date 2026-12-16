"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { ImageIcon, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { MediaPickerDialog } from "@/components/admin/media-picker-dialog";
import { slugify } from "@/lib/utils";
import type { SerializedCategory } from "@/modules/categories/service";

export function CategoryForm({
  initial,
  allCategories,
}: {
  initial?: SerializedCategory;
  allCategories: SerializedCategory[];
}) {
  const router = useRouter();
  const isEdit = Boolean(initial);

  const [name, setName] = useState(initial?.name ?? "");
  const [slug, setSlug] = useState(initial?.slug ?? "");
  const [slugTouched, setSlugTouched] = useState(Boolean(initial));
  const [description, setDescription] = useState(initial?.description ?? "");
  const [imageId, setImageId] = useState<string | null>(initial?.imageId ?? null);
  const [imageUrl, setImageUrl] = useState<string | null>(initial?.imageUrl ?? null);
  const [parentCategoryId, setParentCategoryId] = useState(
    initial?.parentCategoryId ?? ""
  );
  const [displayOrder, setDisplayOrder] = useState(initial?.displayOrder ?? 0);
  const [isActive, setIsActive] = useState(initial?.isActive ?? true);
  const [showInNavigation, setShowInNavigation] = useState(
    initial?.showInNavigation ?? true
  );
  const [featured, setFeatured] = useState(initial?.featured ?? false);
  const [seoTitle, setSeoTitle] = useState(initial?.seo.title ?? "");
  const [seoDescription, setSeoDescription] = useState(
    initial?.seo.description ?? ""
  );

  const [mediaOpen, setMediaOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  const parentOptions = allCategories.filter((c) => c._id !== initial?._id);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        name,
        slug: slug || slugify(name),
        description,
        imageId: imageId || null,
        parentCategoryId: parentCategoryId || null,
        displayOrder: Number(displayOrder) || 0,
        isActive,
        showInNavigation,
        featured,
        seo: {
          title: seoTitle,
          description: seoDescription,
        },
      };

      const res = await fetch(
        isEdit ? `/api/admin/categories/${initial!._id}` : "/api/admin/categories",
        {
          method: isEdit ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        }
      );
      const json = await res.json();
      if (!res.ok || !json.success) {
        toast.error(json?.error?.message || "Failed to save category.");
        return;
      }

      toast.success(isEdit ? "Category updated." : "Category created.");
      router.push("/admin/categories");
      router.refresh();
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="max-w-3xl space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Category Details</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <Label htmlFor="cat-name">Category name *</Label>
              <Input
                id="cat-name"
                value={name}
                onChange={(e) => {
                  const val = e.target.value;
                  setName(val);
                  if (!slugTouched) setSlug(slugify(val));
                }}
                required
                placeholder="e.g. Desk Essentials"
                className="mt-1.5"
              />
            </div>
            <div>
              <Label htmlFor="cat-slug">URL slug *</Label>
              <Input
                id="cat-slug"
                value={slug}
                onChange={(e) => {
                  setSlugTouched(true);
                  setSlug(slugify(e.target.value));
                }}
                required
                placeholder="desk-essentials"
                className="mt-1.5"
              />
            </div>
          </div>

          <div>
            <Label htmlFor="cat-desc">Description</Label>
            <Textarea
              id="cat-desc"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Short helpful summary displayed on category pages..."
              className="mt-1.5"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <Label htmlFor="cat-parent">Parent category (optional)</Label>
              <Select
                id="cat-parent"
                value={parentCategoryId}
                onChange={(e) => setParentCategoryId(e.target.value)}
                className="mt-1.5"
              >
                <option value="">None (Top-level category)</option>
                {parentOptions.map((c) => (
                  <option key={c._id} value={c._id}>
                    {c.name}
                  </option>
                ))}
              </Select>
            </div>

            <div>
              <Label htmlFor="cat-order">Display order</Label>
              <Input
                id="cat-order"
                type="number"
                min={0}
                value={displayOrder}
                onChange={(e) => setDisplayOrder(Number(e.target.value))}
                className="mt-1.5"
              />
            </div>
          </div>

          <div>
            <Label>Category image</Label>
            <div className="mt-1.5 flex items-center gap-4">
              {imageUrl ? (
                <div className="relative h-24 w-24 overflow-hidden rounded-xl border border-[var(--border-hairline)]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={imageUrl}
                    alt={name || "Category preview"}
                    className="h-full w-full object-cover"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      setImageId(null);
                      setImageUrl(null);
                    }}
                    aria-label="Remove image"
                    className="absolute right-1 top-1 rounded-full bg-black/60 p-1 text-white"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </div>
              ) : (
                <div className="flex h-24 w-24 items-center justify-center rounded-xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-surface)]/50 text-[var(--text-muted)]">
                  <ImageIcon className="h-6 w-6" />
                </div>
              )}
              <Button
                type="button"
                variant="outline"
                onClick={() => setMediaOpen(true)}
              >
                {imageUrl ? "Change image" : "Choose or upload image"}
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Visibility & Navigation</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="text-sm font-medium">Active category</p>
              <p className="text-xs text-[var(--text-muted)]">
                Disabling hides the category and its products from public listings.
              </p>
            </div>
            <Switch checked={isActive} onCheckedChange={setIsActive} />
          </div>
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="text-sm font-medium">Show in site navigation</p>
              <p className="text-xs text-[var(--text-muted)]">
                Include in the public header navigation menu.
              </p>
            </div>
            <Switch
              checked={showInNavigation}
              onCheckedChange={setShowInNavigation}
            />
          </div>
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="text-sm font-medium">Featured category</p>
              <p className="text-xs text-[var(--text-muted)]">
                Eligible for featured category sections on the homepage.
              </p>
            </div>
            <Switch checked={featured} onCheckedChange={setFeatured} />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>SEO Settings</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <Label htmlFor="cat-seo-title">SEO title</Label>
            <Input
              id="cat-seo-title"
              value={seoTitle}
              onChange={(e) => setSeoTitle(e.target.value)}
              placeholder="Optional custom meta title"
              className="mt-1.5"
            />
          </div>
          <div>
            <Label htmlFor="cat-seo-desc">SEO description</Label>
            <Textarea
              id="cat-seo-desc"
              value={seoDescription}
              onChange={(e) => setSeoDescription(e.target.value)}
              placeholder="Optional custom meta description"
              className="mt-1.5"
            />
          </div>
        </CardContent>
      </Card>

      <div className="flex items-center gap-3">
        <Button type="submit" disabled={saving}>
          {saving ? "Saving..." : isEdit ? "Save category" : "Create category"}
        </Button>
        <Button
          type="button"
          variant="outline"
          onClick={() => router.push("/admin/categories")}
        >
          Cancel
        </Button>
      </div>

      <MediaPickerDialog
        open={mediaOpen}
        onOpenChange={setMediaOpen}
        title="Select category image"
        onSelect={(media) => {
          setImageId(media._id);
          setImageUrl(media.url);
        }}
      />
    </form>
  );
}

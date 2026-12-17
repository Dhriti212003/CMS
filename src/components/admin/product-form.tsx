"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  ImageIcon,
  X,
  Plus,
  Eye,
  AlertTriangle,
  ArrowUp,
  ArrowDown,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { MediaPickerDialog } from "@/components/admin/media-picker-dialog";
import { TagListInput } from "@/components/admin/tag-list-input";
import { StatusBadge } from "@/components/shared/status-badge";
import { slugify } from "@/lib/utils";
import type { SerializedCategory } from "@/modules/categories/service";
import type { SerializedProduct } from "@/modules/products/service";

export function ProductForm({
  initial,
  categories,
}: {
  initial?: SerializedProduct;
  categories: SerializedCategory[];
}) {
  const router = useRouter();
  const isEdit = Boolean(initial);

  const [name, setName] = useState(initial?.name ?? "");
  const [slug, setSlug] = useState(initial?.slug ?? "");
  const [slugTouched, setSlugTouched] = useState(Boolean(initial));
  const [brand, setBrand] = useState(initial?.brand ?? "");
  const [productType, setProductType] = useState<"GENERAL" | "BOOK">(
    initial?.productType ?? "GENERAL"
  );
  const [bookAuthor, setBookAuthor] = useState(
    initial?.bookDetails?.author ?? ""
  );
  const [bookGenre, setBookGenre] = useState(
    initial?.bookDetails?.genre ?? ""
  );
  const [bookEdition, setBookEdition] = useState(
    initial?.bookDetails?.edition ?? ""
  );
  const [bookIsbn, setBookIsbn] = useState(initial?.bookDetails?.isbn ?? "");
  const [readingPreferences, setReadingPreferences] = useState(
    initial?.bookDetails?.readingPreferences ?? ""
  );
  const [sourceInformation, setSourceInformation] = useState(
    initial?.sourceInformation ?? ""
  );
  const [lastReviewedAt, setLastReviewedAt] = useState(
    initial?.lastReviewedAt ? initial.lastReviewedAt.slice(0, 10) : ""
  );
  const [shortDescription, setShortDescription] = useState(
    initial?.shortDescription ?? ""
  );
  const [description, setDescription] = useState(initial?.description ?? "");
  const [categoryId, setCategoryId] = useState(
    initial?.categoryId ?? categories[0]?._id ?? ""
  );
  const [subcategoryId, setSubcategoryId] = useState(
    initial?.subcategoryId ?? ""
  );
  const [tags, setTags] = useState<string[]>(initial?.tags ?? []);

  const [recommendationReason, setRecommendationReason] = useState(
    initial?.recommendationReason ?? ""
  );
  const [features, setFeatures] = useState<string[]>(initial?.features ?? []);
  const [benefits, setBenefits] = useState<string[]>(initial?.benefits ?? []);
  const [pros, setPros] = useState<string[]>(initial?.pros ?? []);
  const [cons, setCons] = useState<string[]>(initial?.cons ?? []);
  const [useCases, setUseCases] = useState<string[]>(initial?.useCases ?? []);
  const [targetAudience, setTargetAudience] = useState<string[]>(
    initial?.targetAudience ?? []
  );
  const [considerations, setConsiderations] = useState<string[]>(
    initial?.considerations ?? []
  );

  const [mainImageId, setMainImageId] = useState<string | null>(
    initial?.mainImageId ?? null
  );
  const [imageIds, setImageIds] = useState<string[]>(initial?.imageIds ?? []);

  const [affiliateUrl, setAffiliateUrl] = useState(
    initial?.affiliate.url ?? ""
  );
  const [affiliateActive, setAffiliateActive] = useState(
    initial?.affiliate.isActive ?? false
  );

  const [featured, setFeatured] = useState(initial?.featured ?? false);
  const [trending, setTrending] = useState(initial?.trending ?? false);
  const [showOnHomepage, setShowOnHomepage] = useState(
    initial?.showOnHomepage ?? false
  );
  const [displayOrder, setDisplayOrder] = useState(initial?.displayOrder ?? 0);

  const [seoTitle, setSeoTitle] = useState(initial?.seo.title ?? "");
  const [seoDescription, setSeoDescription] = useState(
    initial?.seo.description ?? ""
  );
  const [socialImageId, setSocialImageId] = useState<string | null>(
    initial?.seo.socialImageId ?? null
  );

  const [version, setVersion] = useState<number>(initial?.version ?? 1);
  const [conflictError, setConflictError] = useState("");
  const [saving, setSaving] = useState(false);

  const [pickerTarget, setPickerTarget] = useState<
    "main" | "gallery" | "social" | null
  >(null);
  const [previewOpen, setPreviewOpen] = useState(false);

  const subcategories = categories.filter(
    (c) => c.parentCategoryId === categoryId
  );

  function moveGalleryImage(index: number, direction: -1 | 1) {
    const nextIndex = index + direction;
    if (nextIndex < 0 || nextIndex >= imageIds.length) return;
    const copy = [...imageIds];
    const [item] = copy.splice(index, 1);
    copy.splice(nextIndex, 0, item);
    setImageIds(copy);
  }

  async function submitWithStatus(targetStatus: "DRAFT" | "PUBLISHED") {
    setSaving(true);
    setConflictError("");
    try {
      const payload = {
        name,
        slug: slug || slugify(name),
        brand,
        productType,
        bookDetails: {
          author: bookAuthor,
          genre: bookGenre,
          edition: bookEdition,
          isbn: bookIsbn,
          readingPreferences,
        },
        sourceInformation,
        lastReviewedAt: lastReviewedAt || null,
        shortDescription,
        description,
        categoryId,
        subcategoryId: subcategoryId || null,
        tags,
        mainImageId,
        imageIds,
        recommendationReason,
        features,
        benefits,
        pros,
        cons,
        useCases,
        targetAudience,
        considerations,
        affiliate: {
          url: affiliateUrl.trim(),
          isActive: Boolean(affiliateUrl.trim() && affiliateActive),
        },
        featured,
        trending,
        showOnHomepage,
        displayOrder: Number(displayOrder) || 0,
        status: targetStatus,
        seo: {
          title: seoTitle,
          description: seoDescription,
          socialImageId,
        },
        ...(isEdit ? { version } : {}),
      };

      const res = await fetch(
        isEdit ? `/api/admin/products/${initial!._id}` : "/api/admin/products",
        {
          method: isEdit ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        }
      );

      const json = await res.json();
      if (res.status === 409 && json?.error?.code === "CONFLICT") {
        setConflictError(json.error.message);
        toast.error("Conflict detected: another administrator edited this product.");
        return;
      }

      if (!res.ok || !json.success) {
        const detailMsg = json?.error?.details
          ? Object.values(json.error.details as Record<string, string[]>).flat()[0]
          : null;
        toast.error(detailMsg || json?.error?.message || "Failed to save product.");
        return;
      }

      if (json.data?.version) {
        setVersion(json.data.version);
      }

      toast.success(
        targetStatus === "PUBLISHED"
          ? "Product published and live on the public website."
          : "Product saved as draft."
      );
      router.push("/admin/products");
      router.refresh();
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      {conflictError && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#efb9b3] bg-[#fbe9e7] p-4 text-sm text-[#8d2820]"
        >
          <div className="flex items-start gap-2.5">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" />
            <div>
              <p className="font-semibold">Concurrent edit conflict</p>
              <p className="mt-0.5">{conflictError}</p>
            </div>
          </div>
          <Button
            type="button"
            variant="outline"
            onClick={() => window.location.reload()}
          >
            Reload latest version
          </Button>
        </div>
      )}

      {isEdit && initial && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-4 py-3 text-sm">
          <div className="flex items-center gap-3">
            <StatusBadge status={initial.status} />
            <span className="text-xs text-[var(--text-muted)]">
              Version {version} · Created by {initial.createdByName} · Last
              updated by {initial.updatedByName}
            </span>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setPreviewOpen(true)}
          >
            <Eye className="h-4 w-4" /> Preview card & details
          </Button>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          {/* Basic Information */}
          <Card>
            <CardHeader>
              <CardTitle>Basic Information</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <Label htmlFor="prod-name">Product name *</Label>
                  <Input
                    id="prod-name"
                    value={name}
                    onChange={(e) => {
                      const val = e.target.value;
                      setName(val);
                      if (!slugTouched) setSlug(slugify(val));
                    }}
                    placeholder="e.g. Foldable Aluminum Laptop Stand"
                    className="mt-1.5"
                    required
                  />
                </div>
                <div>
                  <Label htmlFor="prod-slug">URL slug *</Label>
                  <Input
                    id="prod-slug"
                    value={slug}
                    onChange={(e) => {
                      setSlugTouched(true);
                      setSlug(slugify(e.target.value));
                    }}
                    placeholder="foldable-aluminum-laptop-stand"
                    className="mt-1.5"
                    required
                  />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-3">
                <div>
                  <Label htmlFor="prod-brand">Brand (optional)</Label>
                  <Input
                    id="prod-brand"
                    value={brand}
                    onChange={(e) => setBrand(e.target.value)}
                    placeholder="e.g. Portronics"
                    className="mt-1.5"
                  />
                </div>
                <div>
                  <Label htmlFor="prod-cat">Category *</Label>
                  <Select
                    id="prod-cat"
                    value={categoryId}
                    onChange={(e) => {
                      setCategoryId(e.target.value);
                      setSubcategoryId("");
                    }}
                    className="mt-1.5"
                  >
                    {categories.length === 0 ? (
                      <option value="">Create a category first</option>
                    ) : (
                      categories.map((c) => (
                        <option key={c._id} value={c._id}>
                          {c.name}
                          {!c.isActive ? " (Disabled)" : ""}
                        </option>
                      ))
                    )}
                  </Select>
                </div>
                <div>
                  <Label htmlFor="prod-subcat">Subcategory (optional)</Label>
                  <Select
                    id="prod-subcat"
                    value={subcategoryId}
                    onChange={(e) => setSubcategoryId(e.target.value)}
                    className="mt-1.5"
                  >
                    <option value="">None</option>
                    {subcategories.map((s) => (
                      <option key={s._id} value={s._id}>
                        {s.name}
                      </option>
                    ))}
                  </Select>
                </div>
              </div>

              <div>
                <Label htmlFor="prod-short">
                  Short description * (10–360 chars)
                </Label>
                <Textarea
                  id="prod-short"
                  value={shortDescription}
                  onChange={(e) => setShortDescription(e.target.value)}
                  placeholder="Concise summary shown on product cards and search results..."
                  className="mt-1.5 min-h-[72px]"
                  required
                />
              </div>

              <div>
                <Label htmlFor="prod-desc">
                  Detailed description * (min 20 chars)
                </Label>
                <Textarea
                  id="prod-desc"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Thorough, honest product overview explaining build quality, dimensions, and everyday practicality..."
                  className="mt-1.5 min-h-[140px]"
                  required
                />
              </div>

              <div>
                <Label>Tags</Label>
                <div className="mt-1.5">
                  <TagListInput
                    values={tags}
                    onChange={setTags}
                    placeholder="e.g. wfh, ergonomic, under-1000"
                    addLabel="Add tag"
                  />
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Content Type, Book Details & Source */}
          <Card>
            <CardHeader>
              <CardTitle>Content Type & Source</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <Label htmlFor="prod-type">Product type</Label>
                  <Select
                    id="prod-type"
                    value={productType}
                    onChange={(e) =>
                      setProductType(e.target.value === "BOOK" ? "BOOK" : "GENERAL")
                    }
                    className="mt-1.5"
                  >
                    <option value="GENERAL">General product</option>
                    <option value="BOOK">Book</option>
                  </Select>
                </div>
                <div>
                  <Label htmlFor="prod-reviewed">Last reviewed date</Label>
                  <Input
                    id="prod-reviewed"
                    type="date"
                    value={lastReviewedAt}
                    onChange={(e) => setLastReviewedAt(e.target.value)}
                    className="mt-1.5"
                  />
                  <p className="mt-1 text-[11px] text-[var(--text-muted)]">
                    Set only after an editor has actually reviewed this entry.
                  </p>
                </div>
              </div>

              {productType === "BOOK" && (
                <div className="grid gap-4 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)]/40 p-4 sm:grid-cols-2">
                  <div>
                    <Label htmlFor="book-author">Author *</Label>
                    <Input
                      id="book-author"
                      value={bookAuthor}
                      onChange={(e) => setBookAuthor(e.target.value)}
                      placeholder="e.g. James Clear"
                      className="mt-1.5"
                    />
                  </div>
                  <div>
                    <Label htmlFor="book-genre">Genre *</Label>
                    <Input
                      id="book-genre"
                      value={bookGenre}
                      onChange={(e) => setBookGenre(e.target.value)}
                      placeholder="e.g. Self-improvement, personal habits"
                      className="mt-1.5"
                    />
                  </div>
                  <div>
                    <Label htmlFor="book-edition">Edition (optional)</Label>
                    <Input
                      id="book-edition"
                      value={bookEdition}
                      onChange={(e) => setBookEdition(e.target.value)}
                      placeholder="e.g. 2nd edition, paperback"
                      className="mt-1.5"
                    />
                  </div>
                  <div>
                    <Label htmlFor="book-isbn">ISBN (optional)</Label>
                    <Input
                      id="book-isbn"
                      value={bookIsbn}
                      onChange={(e) => setBookIsbn(e.target.value)}
                      placeholder="ISBN-10 or ISBN-13"
                      className="mt-1.5"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <Label htmlFor="book-prefs">
                      Reading preferences / who should read it *
                    </Label>
                    <Textarea
                      id="book-prefs"
                      value={readingPreferences}
                      onChange={(e) => setReadingPreferences(e.target.value)}
                      placeholder="Reading level, style, themes, and what kind of reader will get the most from it..."
                      className="mt-1.5"
                    />
                  </div>
                </div>
              )}

              <div>
                <Label htmlFor="prod-source">Information source / basis *</Label>
                <Textarea
                  id="prod-source"
                  value={sourceInformation}
                  onChange={(e) => setSourceInformation(e.target.value)}
                  placeholder="Explain how this recommendation was researched (e.g. editor evaluation, official specifications, reader feedback). Do not invent testing or purchase claims."
                  className="mt-1.5"
                />
                <p className="mt-1 text-[11px] text-[var(--text-muted)]">
                  Required to publish. Prices, ratings, and review counts are not
                  required and must never be fabricated.
                </p>
              </div>
            </CardContent>
          </Card>

          {/* Recommendation Details */}
          <Card>
            <CardHeader>
              <CardTitle>Recommendation Details</CardTitle>
            </CardHeader>
            <CardContent className="space-y-5">
              <div>
                <Label htmlFor="prod-why">Why we recommend this product</Label>
                <Textarea
                  id="prod-why"
                  value={recommendationReason}
                  onChange={(e) => setRecommendationReason(e.target.value)}
                  placeholder="Explain the problem it solves and why it stood out during research..."
                  className="mt-1.5"
                />
              </div>

              <div className="grid gap-5 sm:grid-cols-2">
                <div>
                  <Label>Key features</Label>
                  <div className="mt-1.5">
                    <TagListInput
                      values={features}
                      onChange={setFeatures}
                      placeholder="Add a key feature"
                    />
                  </div>
                </div>
                <div>
                  <Label>Everyday benefits</Label>
                  <div className="mt-1.5">
                    <TagListInput
                      values={benefits}
                      onChange={setBenefits}
                      placeholder="Add a practical benefit"
                    />
                  </div>
                </div>
                <div>
                  <Label>Genuine pros</Label>
                  <div className="mt-1.5">
                    <TagListInput
                      values={pros}
                      onChange={setPros}
                      placeholder="Add a strength"
                    />
                  </div>
                </div>
                <div>
                  <Label>Honest limitations / cons</Label>
                  <div className="mt-1.5">
                    <TagListInput
                      values={cons}
                      onChange={setCons}
                      placeholder="Add a limitation"
                    />
                  </div>
                </div>
                <div>
                  <Label>Use cases</Label>
                  <div className="mt-1.5">
                    <TagListInput
                      values={useCases}
                      onChange={setUseCases}
                      placeholder="e.g. Hostel desk setup"
                    />
                  </div>
                </div>
                <div>
                  <Label>Ideal target audience</Label>
                  <div className="mt-1.5">
                    <TagListInput
                      values={targetAudience}
                      onChange={setTargetAudience}
                      placeholder="e.g. College students"
                    />
                  </div>
                </div>
              </div>

              <div>
                <Label>Things to consider before buying</Label>
                <div className="mt-1.5">
                  <TagListInput
                    values={considerations}
                    onChange={setConsiderations}
                    placeholder="e.g. Check desk depth before ordering"
                  />
                </div>
              </div>
            </CardContent>
          </Card>

          {/* SEO */}
          <Card>
            <CardHeader>
              <CardTitle>SEO & Social Sharing</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label htmlFor="prod-seo-title">SEO title</Label>
                <Input
                  id="prod-seo-title"
                  value={seoTitle}
                  onChange={(e) => setSeoTitle(e.target.value)}
                  placeholder="Optional custom meta title"
                  className="mt-1.5"
                />
              </div>
              <div>
                <Label htmlFor="prod-seo-desc">SEO description</Label>
                <Textarea
                  id="prod-seo-desc"
                  value={seoDescription}
                  onChange={(e) => setSeoDescription(e.target.value)}
                  placeholder="Optional custom meta description"
                  className="mt-1.5"
                />
              </div>
              <div>
                <Label>Social / Pinterest sharing image (optional)</Label>
                <div className="mt-1.5 flex items-center gap-3">
                  {socialImageId && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={`/api/media/${socialImageId}`}
                      alt="Social preview"
                      className="h-16 w-16 rounded-lg object-cover"
                    />
                  )}
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setPickerTarget("social")}
                  >
                    {socialImageId ? "Change social image" : "Choose social image"}
                  </Button>
                  {socialImageId && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => setSocialImageId(null)}
                    >
                      Clear
                    </Button>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Right Sidebar Column */}
        <div className="space-y-6">
          {/* Publish Actions */}
          <Card>
            <CardHeader>
              <CardTitle>Publishing</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <p className="text-xs text-[var(--text-muted)]">
                Publishing requires complete original editorial fields, a source/basis note, a last-reviewed date, and verified commercial-use images. Affiliate links are optional.
              </p>
              <div className="flex flex-col gap-2">
                <Button
                  type="button"
                  disabled={saving}
                  onClick={() => submitWithStatus("PUBLISHED")}
                >
                  {saving ? "Saving..." : "Publish product"}
                </Button>
                <Button
                  type="button"
                  variant="secondary"
                  disabled={saving}
                  onClick={() => submitWithStatus("DRAFT")}
                >
                  Save as draft
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setPreviewOpen(true)}
                >
                  <Eye className="h-4 w-4" /> Preview
                </Button>
              </div>
            </CardContent>
          </Card>

          {/* Media */}
          <Card>
            <CardHeader>
              <CardTitle>Product Media</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label>Main image (required to publish)</Label>
                <div className="mt-2">
                  {mainImageId ? (
                    <div className="relative aspect-square w-full overflow-hidden rounded-xl border border-[var(--border-hairline)]">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={`/api/media/${mainImageId}`}
                        alt={name || "Main product image"}
                        className="h-full w-full object-cover"
                      />
                      <button
                        type="button"
                        onClick={() => setMainImageId(null)}
                        aria-label="Remove main image"
                        className="absolute right-2 top-2 rounded-full bg-black/65 p-1 text-white"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>
                  ) : (
                    <div className="flex aspect-video w-full flex-col items-center justify-center rounded-xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-surface)]/40 text-xs text-[var(--text-muted)]">
                      <ImageIcon className="mb-1.5 h-6 w-6" />
                      No main image selected
                    </div>
                  )}
                  <Button
                    type="button"
                    variant="outline"
                    className="mt-2 w-full"
                    onClick={() => setPickerTarget("main")}
                  >
                    {mainImageId ? "Replace main image" : "Select or upload main image"}
                  </Button>
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between">
                  <Label>Additional gallery images</Label>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => setPickerTarget("gallery")}
                  >
                    <Plus className="h-3.5 w-3.5" /> Add
                  </Button>
                </div>
                {imageIds.length > 0 && (
                  <div className="mt-2 space-y-2">
                    {imageIds.map((imgId, idx) => (
                      <div
                        key={`${imgId}-${idx}`}
                        className="flex items-center justify-between gap-2 rounded-lg border border-[var(--border-hairline)] p-1.5"
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={`/api/media/${imgId}`}
                          alt={`Gallery item ${idx + 1}`}
                          className="h-12 w-12 rounded object-cover"
                        />
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => moveGalleryImage(idx, -1)}
                            disabled={idx === 0}
                            aria-label="Move image up"
                            className="rounded p-1 hover:bg-[var(--bg-surface)] disabled:opacity-30"
                          >
                            <ArrowUp className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => moveGalleryImage(idx, 1)}
                            disabled={idx === imageIds.length - 1}
                            aria-label="Move image down"
                            className="rounded p-1 hover:bg-[var(--bg-surface)] disabled:opacity-30"
                          >
                            <ArrowDown className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setImageIds(imageIds.filter((_, i) => i !== idx))
                            }
                            aria-label="Remove gallery image"
                            className="rounded p-1 text-[#b43c32] hover:bg-[var(--bg-surface)]"
                          >
                            <X className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Affiliate Information */}
          <Card>
            <CardHeader>
              <CardTitle>Amazon Affiliate (Optional)</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div>
                <Label htmlFor="prod-aff-url">Amazon affiliate URL</Label>
                <Input
                  id="prod-aff-url"
                  type="url"
                  value={affiliateUrl}
                  onChange={(e) => setAffiliateUrl(e.target.value)}
                  placeholder="https://www.amazon.in/dp/..."
                  className="mt-1.5"
                />
                <p className="mt-1 text-[11px] text-[var(--text-muted)]">
                  Leave empty until Amazon Associates approval is active.
                </p>
              </div>
              <div className="flex items-center justify-between">
                <Label htmlFor="prod-aff-active">Affiliate link active</Label>
                <Switch
                  id="prod-aff-active"
                  checked={affiliateActive}
                  onCheckedChange={setAffiliateActive}
                />
              </div>
            </CardContent>
          </Card>

          {/* Visibility */}
          <Card>
            <CardHeader>
              <CardTitle>Discovery Visibility</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex items-center justify-between">
                <Label>Featured product</Label>
                <Switch checked={featured} onCheckedChange={setFeatured} />
              </div>
              <div className="flex items-center justify-between">
                <Label>Curated trending pick</Label>
                <Switch checked={trending} onCheckedChange={setTrending} />
              </div>
              <div className="flex items-center justify-between">
                <Label>Show on homepage</Label>
                <Switch
                  checked={showOnHomepage}
                  onCheckedChange={setShowOnHomepage}
                />
              </div>
              <div>
                <Label htmlFor="prod-order">Display order</Label>
                <Input
                  id="prod-order"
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
      </div>

      <MediaPickerDialog
        open={pickerTarget !== null}
        onOpenChange={(open) => !open && setPickerTarget(null)}
        title="Choose product image"
        onSelect={(media) => {
          if (pickerTarget === "main") {
            setMainImageId(media._id);
          } else if (pickerTarget === "gallery") {
            if (!imageIds.includes(media._id)) {
              setImageIds([...imageIds, media._id]);
            }
          } else if (pickerTarget === "social") {
            setSocialImageId(media._id);
          }
          setPickerTarget(null);
        }}
      />

      {/* Preview Dialog */}
      <Dialog open={previewOpen} onOpenChange={setPreviewOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Product Preview</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            {mainImageId && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={`/api/media/${mainImageId}`}
                alt={name}
                className="max-h-72 w-full rounded-xl object-cover"
              />
            )}
            <h2 className="font-serif text-2xl font-semibold">
              {name || "Untitled product"}
            </h2>
            {brand && (
              <p className="text-xs font-medium text-[var(--text-muted)]">
                Brand: {brand}
              </p>
            )}
            <p className="text-sm font-medium text-[var(--text-primary)]">
              {shortDescription}
            </p>
            <p className="whitespace-pre-line text-sm text-[var(--text-muted)]">
              {description}
            </p>
            {pros.length > 0 && (
              <div>
                <p className="text-xs font-semibold">Pros</p>
                <ul className="list-disc pl-5 text-xs text-[var(--text-muted)]">
                  {pros.map((p, i) => (
                    <li key={i}>{p}</li>
                  ))}
                </ul>
              </div>
            )}
            {cons.length > 0 && (
              <div>
                <p className="text-xs font-semibold">Limitations</p>
                <ul className="list-disc pl-5 text-xs text-[var(--text-muted)]">
                  {cons.map((c, i) => (
                    <li key={i}>{c}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

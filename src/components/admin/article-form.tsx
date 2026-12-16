"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { ImageIcon, X, Eye } from "lucide-react";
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
import { TiptapEditor } from "@/components/admin/tiptap-editor";
import { TagListInput } from "@/components/admin/tag-list-input";
import { slugify } from "@/lib/utils";
import type { SerializedArticle } from "@/modules/articles/service";

export function ArticleForm({
  initial,
  categories,
  products,
  collections,
}: {
  initial?: SerializedArticle;
  categories: Array<{ id: string; label: string }>;
  products: Array<{ id: string; label: string; slug: string }>;
  collections: Array<{ id: string; label: string; slug: string }>;
}) {
  const router = useRouter();
  const isEdit = Boolean(initial);

  const [title, setTitle] = useState(initial?.title ?? "");
  const [slug, setSlug] = useState(initial?.slug ?? "");
  const [slugTouched, setSlugTouched] = useState(Boolean(initial));
  const [excerpt, setExcerpt] = useState(initial?.excerpt ?? "");
  const [content, setContent] = useState(
    initial?.content ?? "<p>Start writing your buying guide...</p>"
  );
  const [featuredImageId, setFeaturedImageId] = useState<string | null>(
    initial?.featuredImageId ?? null
  );
  const [categoryId, setCategoryId] = useState(initial?.categoryId ?? "");
  const [tags, setTags] = useState<string[]>(initial?.tags ?? []);
  const [relatedProductIds, setRelatedProductIds] = useState<string[]>(
    initial?.relatedProductIds ?? []
  );
  const [relatedCollectionIds, setRelatedCollectionIds] = useState<string[]>(
    initial?.relatedCollectionIds ?? []
  );
  const [featured, setFeatured] = useState(initial?.featured ?? false);
  const [seoTitle, setSeoTitle] = useState(initial?.seo.title ?? "");
  const [seoDescription, setSeoDescription] = useState(
    initial?.seo.description ?? ""
  );
  const [version] = useState(initial?.version ?? 1);

  const [mediaOpen, setMediaOpen] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  function toggleId(list: string[], id: string, setter: (v: string[]) => void) {
    if (list.includes(id)) setter(list.filter((item) => item !== id));
    else setter([...list, id]);
  }

  async function saveWithStatus(status: "DRAFT" | "PUBLISHED") {
    setSaving(true);
    try {
      const res = await fetch(
        isEdit ? `/api/admin/articles/${initial!._id}` : "/api/admin/articles",
        {
          method: isEdit ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            title,
            slug: slug || slugify(title),
            excerpt,
            content,
            featuredImageId,
            categoryId: categoryId || null,
            tags,
            relatedProductIds,
            relatedCollectionIds,
            featured,
            status,
            seo: { title: seoTitle, description: seoDescription },
            ...(isEdit ? { version } : {}),
          }),
        }
      );
      const json = await res.json();
      if (!res.ok || !json.success) {
        toast.error(json?.error?.message || "Failed to save article.");
        return;
      }
      toast.success(
        status === "PUBLISHED" ? "Buying guide published." : "Article saved as draft."
      );
      router.push("/admin/articles");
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
            <CardTitle>Article Content</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <Label htmlFor="art-title">Title *</Label>
                <Input
                  id="art-title"
                  value={title}
                  onChange={(e) => {
                    const val = e.target.value;
                    setTitle(val);
                    if (!slugTouched) setSlug(slugify(val));
                  }}
                  placeholder="e.g. How to Build an Ergonomic Study Desk Under ₹3,000"
                  className="mt-1.5"
                />
              </div>
              <div>
                <Label htmlFor="art-slug">URL slug *</Label>
                <Input
                  id="art-slug"
                  value={slug}
                  onChange={(e) => {
                    setSlugTouched(true);
                    setSlug(slugify(e.target.value));
                  }}
                  placeholder="ergonomic-study-desk-guide"
                  className="mt-1.5"
                />
              </div>
            </div>

            <div>
              <Label htmlFor="art-excerpt">Excerpt * (15–500 chars)</Label>
              <Textarea
                id="art-excerpt"
                value={excerpt}
                onChange={(e) => setExcerpt(e.target.value)}
                placeholder="Concise summary displayed on the blog listing and homepage..."
                className="mt-1.5 min-h-[75px]"
              />
            </div>

            <div>
              <Label>Rich-text editor</Label>
              <div className="mt-1.5">
                <TiptapEditor
                  value={content}
                  onChange={setContent}
                  products={products}
                />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Related Products & Collections</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-6 sm:grid-cols-2">
            <div>
              <Label>Recommended products ({relatedProductIds.length})</Label>
              <div className="mt-2 max-h-52 space-y-1.5 overflow-y-auto rounded-lg border border-[var(--border-hairline)] p-2.5">
                {products.length === 0 ? (
                  <p className="text-xs text-[var(--text-muted)]">No products yet.</p>
                ) : (
                  products.map((p) => (
                    <label
                      key={p.id}
                      className="flex cursor-pointer items-center gap-2 rounded px-1.5 py-1 text-xs hover:bg-[var(--bg-surface)]"
                    >
                      <input
                        type="checkbox"
                        checked={relatedProductIds.includes(p.id)}
                        onChange={() =>
                          toggleId(relatedProductIds, p.id, setRelatedProductIds)
                        }
                      />
                      <span className="truncate">{p.label}</span>
                    </label>
                  ))
                )}
              </div>
            </div>

            <div>
              <Label>Related collections ({relatedCollectionIds.length})</Label>
              <div className="mt-2 max-h-52 space-y-1.5 overflow-y-auto rounded-lg border border-[var(--border-hairline)] p-2.5">
                {collections.length === 0 ? (
                  <p className="text-xs text-[var(--text-muted)]">
                    No collections yet.
                  </p>
                ) : (
                  collections.map((c) => (
                    <label
                      key={c.id}
                      className="flex cursor-pointer items-center gap-2 rounded px-1.5 py-1 text-xs hover:bg-[var(--bg-surface)]"
                    >
                      <input
                        type="checkbox"
                        checked={relatedCollectionIds.includes(c.id)}
                        onChange={() =>
                          toggleId(
                            relatedCollectionIds,
                            c.id,
                            setRelatedCollectionIds
                          )
                        }
                      />
                      <span className="truncate">{c.label}</span>
                    </label>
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
              <Label htmlFor="art-seo-title">SEO title</Label>
              <Input
                id="art-seo-title"
                value={seoTitle}
                onChange={(e) => setSeoTitle(e.target.value)}
                className="mt-1.5"
              />
            </div>
            <div>
              <Label htmlFor="art-seo-desc">SEO description</Label>
              <Textarea
                id="art-seo-desc"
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
              {saving ? "Saving..." : "Publish buying guide"}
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
              onClick={() => setPreviewOpen(true)}
            >
              <Eye className="h-4 w-4" /> Preview
            </Button>
            <Button
              type="button"
              variant="ghost"
              onClick={() => router.push("/admin/articles")}
            >
              Cancel
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Featured Image</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {featuredImageId ? (
              <div className="relative aspect-[4/3] overflow-hidden rounded-xl border border-[var(--border-hairline)]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={`/api/media/${featuredImageId}`}
                  alt={title || "Featured image"}
                  className="h-full w-full object-cover"
                />
                <button
                  type="button"
                  onClick={() => setFeaturedImageId(null)}
                  className="absolute right-2 top-2 rounded-full bg-black/65 p-1 text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            ) : (
              <div className="flex aspect-[4/3] flex-col items-center justify-center rounded-xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-surface)]/40 text-xs text-[var(--text-muted)]">
                <ImageIcon className="mb-1 h-6 w-6" />
                No featured image
              </div>
            )}
            <Button
              type="button"
              variant="outline"
              className="w-full"
              onClick={() => setMediaOpen(true)}
            >
              Select featured image
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Organization</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label htmlFor="art-cat">Category</Label>
              <Select
                id="art-cat"
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                className="mt-1.5"
              >
                <option value="">Uncategorized</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.label}
                  </option>
                ))}
              </Select>
            </div>
            <div>
              <Label>Tags</Label>
              <div className="mt-1.5">
                <TagListInput
                  values={tags}
                  onChange={setTags}
                  placeholder="Add article tag"
                />
              </div>
            </div>
            <div className="flex items-center justify-between">
              <Label>Featured article</Label>
              <Switch checked={featured} onCheckedChange={setFeatured} />
            </div>
          </CardContent>
        </Card>
      </div>

      <MediaPickerDialog
        open={mediaOpen}
        onOpenChange={setMediaOpen}
        variant="editorial"
        title="Select featured article image"
        onSelect={(m) => setFeaturedImageId(m._id)}
      />

      <Dialog open={previewOpen} onOpenChange={setPreviewOpen}>
        <DialogContent className="max-w-3xl">
          <DialogHeader>
            <DialogTitle>Article Preview</DialogTitle>
          </DialogHeader>
          <article className="space-y-4">
            <h2 className="font-serif text-3xl font-semibold">
              {title || "Untitled Guide"}
            </h2>
            <p className="text-sm text-[var(--text-muted)]">{excerpt}</p>
            <div
              className="editorial-prose border-t border-[var(--border-hairline)] pt-4"
              dangerouslySetInnerHTML={{ __html: content }}
            />
          </article>
        </DialogContent>
      </Dialog>
    </div>
  );
}

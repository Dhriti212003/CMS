"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Upload,
  Search,
  Trash2,
  Edit3,
  HardDrive,
  AlertTriangle,
  CheckCircle2,
  ImageIcon,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { formatBytes, formatDate } from "@/lib/utils";
import type { MediaUsageReference, StorageSummary } from "@/modules/media/service";

interface MediaRecord {
  _id: string;
  originalFileName: string;
  fileName: string;
  mimeType: string;
  originalSize: number;
  size: number;
  width: number;
  height: number;
  altText: string;
  source: string;
  licenseInformation: string;
  url: string;
  createdAt: string;
}

export default function AdminMediaPage() {
  const [items, setItems] = useState<MediaRecord[]>([]);
  const [storage, setStorage] = useState<StorageSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  const [altText, setAltText] = useState("");
  const [source, setSource] = useState("");
  const [licenseInfo, setLicenseInfo] = useState("");
  const [variant, setVariant] = useState<"product" | "editorial">("product");
  const [dragActive, setDragActive] = useState(false);

  const [selected, setSelected] = useState<MediaRecord | null>(null);
  const [selectedRefs, setSelectedRefs] = useState<MediaUsageReference[]>([]);
  const [editAlt, setEditAlt] = useState("");
  const [editSource, setEditSource] = useState("");
  const [editLicense, setEditLicense] = useState("");
  const [savingMeta, setSavingMeta] = useState(false);

  const fetchAll = useCallback(async () => {
    setLoading(true);
    try {
      const [mediaRes, storageRes] = await Promise.all([
        fetch(
          `/api/admin/media?page=${page}&pageSize=24&q=${encodeURIComponent(
            search
          )}`
        ),
        fetch("/api/admin/storage"),
      ]);
      const mediaJson = await mediaRes.json();
      const storageJson = await storageRes.json();
      if (mediaJson.success) {
        setItems(mediaJson.data);
        setTotalPages(mediaJson.pagination.totalPages || 1);
      }
      if (storageJson.success) {
        setStorage(storageJson.data);
      }
    } catch {
      toast.error("Failed to load media library.");
    } finally {
      setLoading(false);
    }
  }, [page, search]);

  useEffect(() => {
    fetchAll();
  }, [fetchAll]);

  async function handleUpload(files: FileList | null) {
    if (!files || files.length === 0) return;
    setUploading(true);
    try {
      const formData = new FormData();
      Array.from(files).forEach((f) => formData.append("files", f));
      formData.append("altText", altText);
      formData.append("source", source);
      formData.append("licenseInformation", licenseInfo);
      formData.append("variant", variant);

      const res = await fetch("/api/admin/media", {
        method: "POST",
        body: formData,
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        toast.error(json?.error?.message || "Upload failed.");
        return;
      }

      toast.success(json.message || "Images uploaded and converted to WebP.");
      setAltText("");
      setSource("");
      setLicenseInfo("");
      await fetchAll();
    } catch {
      toast.error("Network error during upload.");
    } finally {
      setUploading(false);
    }
  }

  async function openInspector(item: MediaRecord) {
    setSelected(item);
    setEditAlt(item.altText);
    setEditSource(item.source);
    setEditLicense(item.licenseInformation);
    setSelectedRefs([]);
    try {
      const res = await fetch(`/api/admin/media/${item._id}`);
      const json = await res.json();
      if (json.success) {
        setSelectedRefs(json.data.references || []);
      }
    } catch {
      // ignore
    }
  }

  async function handleSaveMetadata() {
    if (!selected) return;
    setSavingMeta(true);
    try {
      const res = await fetch(`/api/admin/media/${selected._id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          altText: editAlt,
          source: editSource,
          licenseInformation: editLicense,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        toast.error(json?.error?.message || "Failed to update metadata.");
        return;
      }
      toast.success("Image details saved.");
      setSelected(null);
      await fetchAll();
    } finally {
      setSavingMeta(false);
    }
  }

  async function handleDelete(item: MediaRecord) {
    try {
      const res = await fetch(`/api/admin/media/${item._id}`, {
        method: "DELETE",
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        toast.error(json?.error?.message || "Unable to delete image.");
        return;
      }
      toast.success("Image deleted.");
      setSelected(null);
      await fetchAll();
    } catch {
      toast.error("Failed to delete image.");
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-serif text-3xl font-semibold">Media Library</h1>
        <p className="mt-1 text-sm text-[var(--text-muted)]">
          Upload JPEG, PNG, or WebP images (max 5 MB). Images are validated, stripped of EXIF metadata, resized, converted to WebP, and stored in MongoDB.
        </p>
      </div>

      {/* Storage Summary */}
      {storage && (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 text-base">
              <HardDrive className="h-4 w-4 text-[var(--accent-primary)]" />
              Image storage estimate
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="grid gap-3 sm:grid-cols-4">
              <div className="rounded-lg bg-[var(--bg-surface)]/70 p-3">
                <p className="text-xs text-[var(--text-muted)]">Total images</p>
                <p className="mt-1 text-xl font-semibold">{storage.totalMediaCount}</p>
              </div>
              <div className="rounded-lg bg-[var(--bg-surface)]/70 p-3">
                <p className="text-xs text-[var(--text-muted)]">Processed bytes</p>
                <p className="mt-1 text-xl font-semibold">
                  {formatBytes(storage.totalProcessedBytes)}
                </p>
              </div>
              <div className="rounded-lg bg-[var(--bg-surface)]/70 p-3">
                <p className="text-xs text-[var(--text-muted)]">Average size</p>
                <p className="mt-1 text-xl font-semibold">
                  {formatBytes(storage.averageImageBytes)}
                </p>
              </div>
              <div className="rounded-lg bg-[var(--bg-surface)]/70 p-3">
                <p className="text-xs text-[var(--text-muted)]">Unused images</p>
                <p className="mt-1 text-xl font-semibold">{storage.unusedMediaCount}</p>
              </div>
            </div>
            <p className="text-xs text-[var(--text-muted)]">{storage.note}</p>
            {storage.warningLevel !== "normal" && (
              <div className="flex items-center gap-2 rounded-lg border border-[#ead0ad] bg-[#f9efe1] px-3 py-2 text-xs text-[#7c4b15]">
                <AlertTriangle className="h-4 w-4 shrink-0" />
                <span>
                  Storage threshold alert ({storage.warningLevel.toUpperCase()}):
                  consider pruning unused assets.
                </span>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Upload Dropzone */}
      <Card>
        <CardContent className="pt-5">
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setDragActive(true);
            }}
            onDragLeave={() => setDragActive(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragActive(false);
              handleUpload(e.dataTransfer.files);
            }}
            className={`rounded-xl border-2 border-dashed p-6 transition-colors ${
              dragActive
                ? "border-[var(--accent-primary)] bg-[var(--bg-surface)]"
                : "border-[var(--border-strong)] bg-[var(--bg-surface)]/40"
            }`}
          >
            <div className="grid gap-4 md:grid-cols-4">
              <div>
                <Label htmlFor="media-alt">Default alt text</Label>
                <Input
                  id="media-alt"
                  value={altText}
                  onChange={(e) => setAltText(e.target.value)}
                  placeholder="Describe image for accessibility"
                  className="mt-1.5"
                />
              </div>
              <div>
                <Label htmlFor="media-source">Image source / owner</Label>
                <Input
                  id="media-source"
                  value={source}
                  onChange={(e) => setSource(e.target.value)}
                  placeholder="Original photo / Licensed asset"
                  className="mt-1.5"
                />
              </div>
              <div>
                <Label htmlFor="media-license">License / permission</Label>
                <Input
                  id="media-license"
                  value={licenseInfo}
                  onChange={(e) => setLicenseInfo(e.target.value)}
                  placeholder="e.g. Own photography"
                  className="mt-1.5"
                />
              </div>
              <div>
                <Label htmlFor="media-variant">Compression preset</Label>
                <select
                  id="media-variant"
                  value={variant}
                  onChange={(e) =>
                    setVariant(e.target.value === "editorial" ? "editorial" : "product")
                  }
                  className="mt-1.5 flex h-10 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-3 text-sm"
                >
                  <option value="product">Product (WebP 82%)</option>
                  <option value="editorial">Editorial / Pinterest (WebP 85%)</option>
                </select>
              </div>
            </div>

            <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
              <p className="text-xs text-[var(--text-muted)]">
                Drag and drop one or multiple images here, or browse files.
              </p>
              <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-[var(--accent-primary)] px-4 py-2 text-sm font-medium text-white hover:bg-[var(--accent-primary-hover)]">
                <Upload className="h-4 w-4" />
                <span>{uploading ? "Processing & uploading..." : "Choose images"}</span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  multiple
                  disabled={uploading}
                  onChange={(e) => handleUpload(e.target.files)}
                  className="sr-only"
                />
              </label>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Search */}
      <div className="relative max-w-md">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
        <Input
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setPage(1);
          }}
          placeholder="Search media by filename or alt text..."
          className="pl-9"
        />
      </div>

      {/* Media Grid */}
      {loading ? (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <div
              key={i}
              className="aspect-square animate-pulse rounded-xl bg-[var(--bg-surface)]"
            />
          ))}
        </div>
      ) : items.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-[var(--border-strong)] py-14 text-center">
          <ImageIcon className="h-9 w-9 text-[var(--text-muted)]" />
          <p className="mt-2 font-medium">No images in the Media Library</p>
          <p className="mt-1 text-sm text-[var(--text-muted)]">
            Upload images above to reuse them across products, categories, collections, and guides.
          </p>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
            {items.map((item) => (
              <div
                key={item._id}
                className="overflow-hidden rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)]"
              >
                <button
                  type="button"
                  onClick={() => openInspector(item)}
                  className="block aspect-square w-full overflow-hidden bg-[var(--bg-surface)] text-left"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={item.url}
                    alt={item.altText || item.fileName}
                    className="h-full w-full object-cover"
                  />
                </button>
                <div className="p-3">
                  <p className="truncate text-sm font-medium">{item.fileName}</p>
                  <p className="mt-0.5 truncate text-xs text-[var(--text-muted)]">
                    {item.altText || "Missing alt text"}
                  </p>
                  <div className="mt-2 flex items-center justify-between text-[11px] text-[var(--text-muted)]">
                    <span>
                      {item.width}×{item.height} · {formatBytes(item.size)}
                    </span>
                    <button
                      type="button"
                      onClick={() => openInspector(item)}
                      className="inline-flex items-center gap-1 font-medium text-[var(--accent-primary)] hover:underline"
                    >
                      <Edit3 className="h-3 w-3" /> Inspect
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {totalPages > 1 && (
            <div className="flex items-center justify-end gap-2">
              <Button
                variant="outline"
                size="sm"
                disabled={page <= 1}
                onClick={() => setPage((p) => p - 1)}
              >
                Previous
              </Button>
              <span className="text-xs text-[var(--text-muted)]">
                Page {page} of {totalPages}
              </span>
              <Button
                variant="outline"
                size="sm"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => p + 1)}
              >
                Next
              </Button>
            </div>
          )}
        </>
      )}

      {/* Inspector Modal */}
      <Dialog
        open={Boolean(selected)}
        onOpenChange={(open) => !open && setSelected(null)}
      >
        <DialogContent className="max-w-2xl">
          {selected && (
            <>
              <DialogHeader>
                <DialogTitle>Image Details & Usage</DialogTitle>
                <DialogDescription>
                  Uploaded {formatDate(selected.createdAt)} · Original{" "}
                  {formatBytes(selected.originalSize)} → WebP{" "}
                  {formatBytes(selected.size)}
                </DialogDescription>
              </DialogHeader>

              <div className="grid gap-5 sm:grid-cols-2">
                <div className="overflow-hidden rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={selected.url}
                    alt={selected.altText || selected.fileName}
                    className="h-full max-h-72 w-full object-contain"
                  />
                </div>

                <div className="space-y-3">
                  <div>
                    <Label htmlFor="edit-alt">Alt text</Label>
                    <Input
                      id="edit-alt"
                      value={editAlt}
                      onChange={(e) => setEditAlt(e.target.value)}
                      className="mt-1"
                    />
                  </div>
                  <div>
                    <Label htmlFor="edit-source">Source</Label>
                    <Input
                      id="edit-source"
                      value={editSource}
                      onChange={(e) => setEditSource(e.target.value)}
                      className="mt-1"
                    />
                  </div>
                  <div>
                    <Label htmlFor="edit-license">License / permission</Label>
                    <Input
                      id="edit-license"
                      value={editLicense}
                      onChange={(e) => setEditLicense(e.target.value)}
                      className="mt-1"
                    />
                  </div>
                </div>
              </div>

              <div className="mt-4 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)]/50 p-3 text-xs">
                {selectedRefs.length === 0 ? (
                  <p className="flex items-center gap-1.5 text-[var(--accent-primary)]">
                    <CheckCircle2 className="h-4 w-4" /> Not currently referenced by any content. Safe to delete.
                  </p>
                ) : (
                  <div>
                    <p className="font-semibold text-[var(--text-primary)]">
                      Referenced by {selectedRefs.length} item(s) (deletion blocked):
                    </p>
                    <ul className="mt-1 list-disc pl-5 text-[var(--text-muted)]">
                      {selectedRefs.map((ref) => (
                        <li key={`${ref.type}-${ref.id}`}>
                          {ref.type}: {ref.label}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
                <Button
                  type="button"
                  variant="destructive"
                  disabled={selectedRefs.length > 0}
                  onClick={() => handleDelete(selected)}
                >
                  <Trash2 className="h-4 w-4" /> Delete image
                </Button>
                <div className="flex gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setSelected(null)}
                  >
                    Close
                  </Button>
                  <Button
                    type="button"
                    onClick={handleSaveMetadata}
                    disabled={savingMeta}
                  >
                    {savingMeta ? "Saving..." : "Save metadata"}
                  </Button>
                </div>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

"use client";

import { useCallback, useEffect, useState } from "react";
import { Upload, Search, Check, ImageIcon } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { formatBytes } from "@/lib/utils";

export interface MediaItemOption {
  _id: string;
  title?: string;
  fileName: string;
  originalFileName: string;
  url: string;
  altText: string;
  width: number;
  height: number;
  size: number;
  verificationStatus?: string;
  commercialUse?: string;
  assetType?: string;
}

function canPublishMedia(item: MediaItemOption): boolean {
  return (
    item.verificationStatus === "VERIFIED" &&
    item.commercialUse === "ALLOWED" &&
    item.assetType !== "AMAZON_PROVIDED_CONTENT"
  );
}

export function MediaPickerDialog({
  open,
  onOpenChange,
  onSelect,
  title = "Select or upload image",
  variant = "product",
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSelect: (media: MediaItemOption) => void;
  title?: string;
  variant?: "product" | "editorial";
}) {
  const [items, setItems] = useState<MediaItemOption[]>([]);
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [search, setSearch] = useState("");
  const [altText, setAltText] = useState("");

  const loadMedia = useCallback(async (q = "") => {
    setLoading(true);
    try {
      const res = await fetch(
        `/api/admin/media?pageSize=30&q=${encodeURIComponent(q)}`
      );
      const json = await res.json();
      if (json.success) {
        setItems(json.data);
      }
    } catch {
      toast.error("Failed to load media library.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (open) {
      loadMedia(search);
    }
  }, [open, search, loadMedia]);

  async function handleFileUpload(files: FileList | null) {
    if (!files || files.length === 0) return;
    setUploading(true);
    try {
      const formData = new FormData();
      Array.from(files).forEach((file) => formData.append("files", file));
      formData.append("altText", altText);
      formData.append("variant", variant);

      const res = await fetch("/api/admin/media", {
        method: "POST",
        body: formData,
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        toast.error(json?.error?.message || "Image upload failed.");
        return;
      }

      const uploadedList = Array.isArray(json.data) ? json.data : [json.data];
      toast.warning(
        "Image uploaded and optimized. Rights are PENDING; verify it in the Media Library before publishing."
      );
      setAltText("");
      await loadMedia(search);
      if (uploadedList[0]) {
        onSelect(uploadedList[0]);
        onOpenChange(false);
      }
    } catch {
      toast.error("Upload failed. Check file size (max 5 MB) and format.");
    } finally {
      setUploading(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>
            Choose an image from the Media Library or upload a new JPEG, PNG, or
            WebP file (converted to WebP). New uploads start PENDING rights
            verification. Pending images can be attached to drafts, but
            publishing is blocked until a Super Admin verifies commercial-use
            rights.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-5">
          {/* Quick Upload Strip */}
          <div className="rounded-xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-surface)]/60 p-4">
            <div className="grid gap-3 sm:grid-cols-[1fr_auto] sm:items-end">
              <div>
                <Label htmlFor="picker-alt">Alt text for new upload (recommended)</Label>
                <Input
                  id="picker-alt"
                  value={altText}
                  onChange={(e) => setAltText(e.target.value)}
                  placeholder="e.g. Bamboo desktop organizer with phone slot"
                  className="mt-1.5"
                />
              </div>
              <label className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-lg bg-[var(--accent-primary)] px-4 py-2.5 text-sm font-medium text-white hover:bg-[var(--accent-primary-hover)]">
                <Upload className="h-4 w-4" aria-hidden="true" />
                <span>{uploading ? "Optimizing..." : "Upload image"}</span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="sr-only"
                  disabled={uploading}
                  onChange={(e) => handleFileUpload(e.target.files)}
                />
              </label>
            </div>
          </div>

          {/* Search Existing */}
          <div className="relative">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]"
              aria-hidden="true"
            />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search images by filename or alt text..."
              className="pl-9"
            />
          </div>

          {loading ? (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {Array.from({ length: 8 }).map((_, i) => (
                <div
                  key={i}
                  className="aspect-square animate-pulse rounded-xl bg-[var(--bg-surface)]"
                />
              ))}
            </div>
          ) : items.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-xl border border-[var(--border-hairline)] py-10 text-center">
              <ImageIcon className="h-8 w-8 text-[var(--text-muted)]" />
              <p className="mt-2 text-sm text-[var(--text-muted)]">
                No matching images found. Upload one above.
              </p>
            </div>
          ) : (
            <div className="grid max-h-[45vh] grid-cols-2 gap-3 overflow-y-auto pr-1 sm:grid-cols-4">
              {items.map((item) => (
                <button
                  key={item._id}
                  type="button"
                  onClick={() => {
                    onSelect(item);
                    onOpenChange(false);
                  }}
                  aria-label={`${item.title || item.altText || item.fileName} (${
                    item.verificationStatus ?? "PENDING"
                  })`}
                  className="group relative flex flex-col overflow-hidden rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] text-left transition hover:border-[var(--accent-primary)]"
                >
                  <div className="aspect-square w-full overflow-hidden bg-[var(--bg-surface)]">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={item.url}
                      alt={item.altText || item.fileName}
                      className="h-full w-full object-cover"
                    />
                  </div>
                  <div className="space-y-1 p-2">
                    <p className="truncate text-xs font-medium text-[var(--text-primary)]">
                      {item.title || item.altText || item.fileName}
                    </p>
                    <p className="text-[11px] text-[var(--text-muted)]">
                      {item.width}×{item.height} · {formatBytes(item.size)}
                    </p>
                    <p
                      className={`truncate text-[10px] font-semibold ${
                        canPublishMedia(item)
                          ? "text-[#1d4c33]"
                          : "text-[#8d2820]"
                      }`}
                    >
                      {item.verificationStatus ?? "PENDING"} ·{" "}
                      {item.commercialUse ?? "UNKNOWN"} ·{" "}
                      {canPublishMedia(item)
                        ? "Publish-ready"
                        : "Drafts only — verify before publishing"}
                    </p>
                  </div>
                  <span className="absolute right-2 top-2 hidden rounded-full bg-[var(--accent-primary)] p-1 text-white group-hover:block">
                    <Check className="h-3.5 w-3.5" />
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>
        <div className="mt-4 flex justify-end">
          <Button variant="outline" type="button" onClick={() => onOpenChange(false)}>
            Close
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

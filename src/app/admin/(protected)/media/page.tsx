"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Upload,
  Search,
  Trash2,
  Edit3,
  HardDrive,
  AlertTriangle,
  CheckCircle2,
  ImageIcon,
  ShieldCheck,
  XCircle,
  RotateCcw,
  ClipboardList,
} from "lucide-react";
import { toast } from "sonner";
import {
  ASSET_TYPES,
  COMMERCIAL_USE_STATUSES,
  MEDIA_LICENSE_TYPES,
  MEDIA_VERIFICATION_STATUSES,
} from "@/config/constants";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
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
  title: string;
  originalFileName: string;
  fileName: string;
  mimeType: string;
  originalSize: number;
  size: number;
  width: number;
  height: number;
  altText: string;
  source: string;
  sourceUrl: string;
  creator: string;
  licenseType: string;
  licenseUrl: string;
  licenseInformation: string;
  attributionRequirements: string;
  commercialUse: string;
  assetType: string;
  verificationStatus: string;
  verificationNotes: string;
  verifiedBy: string | null;
  verifiedAt: string | null;
  url: string;
  createdAt: string;
}

const ASSET_TYPE_LABELS: Record<string, string> = {
  ORIGINAL_PHOTOGRAPHY: "Original photography",
  LICENSED_STOCK: "Licensed stock",
  AUTHORIZED_PRODUCT_IMAGE: "Authorized product image",
  ORIGINAL_GRAPHIC: "Original graphic",
  DECORATIVE_3D_ASSET: "Decorative 3D asset",
  AMAZON_PROVIDED_CONTENT: "Amazon-provided content (not cacheable)",
};

const LICENSE_LABELS: Record<string, string> = {
  UNKNOWN: "Unknown",
  ORIGINAL_WORK: "Original work",
  PUBLIC_DOMAIN: "Public domain",
  CC0: "CC0",
  CC_BY: "CC BY",
  CC_BY_SA: "CC BY-SA",
  COMMERCIAL_LICENSE: "Commercial license",
  AUTHORIZED_PERMISSION: "Authorized permission",
};

function statusClasses(status: string) {
  if (status === "VERIFIED") return "bg-[#e5f2e8] text-[#1d4c33] border-[#b7dcc5]";
  if (status === "REJECTED") return "bg-[#fbe9e7] text-[#8d2820] border-[#efb9b3]";
  return "bg-[#f9efe1] text-[#7c4b15] border-[#ead0ad]";
}

export default function AdminMediaPage() {
  const [items, setItems] = useState<MediaRecord[]>([]);
  const [storage, setStorage] = useState<StorageSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [search, setSearch] = useState("");
  const [verificationFilter, setVerificationFilter] = useState("");
  const [assetTypeFilter, setAssetTypeFilter] = useState("");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  const [title, setTitle] = useState("");
  const [altText, setAltText] = useState("");
  const [source, setSource] = useState("");
  const [sourceUrl, setSourceUrl] = useState("");
  const [creator, setCreator] = useState("");
  const [licenseType, setLicenseType] = useState("UNKNOWN");
  const [licenseUrl, setLicenseUrl] = useState("");
  const [licenseInfo, setLicenseInfo] = useState("");
  const [attributionRequirements, setAttributionRequirements] = useState("");
  const [commercialUse, setCommercialUse] = useState("UNKNOWN");
  const [assetType, setAssetType] = useState("ORIGINAL_PHOTOGRAPHY");
  const [variant, setVariant] = useState<"product" | "editorial">("product");
  const [dragActive, setDragActive] = useState(false);

  const [selected, setSelected] = useState<MediaRecord | null>(null);
  const [selectedRefs, setSelectedRefs] = useState<MediaUsageReference[]>([]);
  const [edit, setEdit] = useState({
    title: "",
    altText: "",
    source: "",
    sourceUrl: "",
    creator: "",
    licenseType: "UNKNOWN",
    licenseUrl: "",
    licenseInformation: "",
    attributionRequirements: "",
    commercialUse: "UNKNOWN",
    assetType: "ORIGINAL_PHOTOGRAPHY",
    verificationNotes: "",
  });
  const [savingMeta, setSavingMeta] = useState(false);
  const [verifying, setVerifying] = useState(false);

  const fetchAll = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        page: String(page),
        pageSize: "24",
        q: search,
      });
      if (verificationFilter) {
        params.set("verificationStatus", verificationFilter);
      }
      if (assetTypeFilter) params.set("assetType", assetTypeFilter);
      const [mediaRes, storageRes] = await Promise.all([
        fetch(`/api/admin/media?${params.toString()}`),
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
  }, [page, search, verificationFilter, assetTypeFilter]);

  useEffect(() => {
    fetchAll();
  }, [fetchAll]);

  function resetUploadFields() {
    setTitle("");
    setAltText("");
    setSource("");
    setSourceUrl("");
    setCreator("");
    setLicenseType("UNKNOWN");
    setLicenseUrl("");
    setLicenseInfo("");
    setAttributionRequirements("");
    setCommercialUse("UNKNOWN");
    setAssetType("ORIGINAL_PHOTOGRAPHY");
  }

  async function handleUpload(files: FileList | null) {
    if (!files || files.length === 0) return;
    setUploading(true);
    try {
      const formData = new FormData();
      Array.from(files).forEach((f) => formData.append("files", f));
      formData.append("title", title);
      formData.append("altText", altText);
      formData.append("source", source);
      formData.append("sourceUrl", sourceUrl);
      formData.append("creator", creator);
      formData.append("licenseType", licenseType);
      formData.append("licenseUrl", licenseUrl);
      formData.append("licenseInformation", licenseInfo);
      formData.append("attributionRequirements", attributionRequirements);
      formData.append("commercialUse", commercialUse);
      formData.append("assetType", assetType);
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

      toast.success(
        json.message ||
          "Images uploaded and converted to WebP. Rights are pending until verified."
      );
      resetUploadFields();
      await fetchAll();
    } catch {
      toast.error("Network error during upload.");
    } finally {
      setUploading(false);
    }
  }

  async function openInspector(item: MediaRecord) {
    setSelected(item);
    setEdit({
      title: item.title || "",
      altText: item.altText || "",
      source: item.source || "",
      sourceUrl: item.sourceUrl || "",
      creator: item.creator || "",
      licenseType: item.licenseType || "UNKNOWN",
      licenseUrl: item.licenseUrl || "",
      licenseInformation: item.licenseInformation || "",
      attributionRequirements: item.attributionRequirements || "",
      commercialUse: item.commercialUse || "UNKNOWN",
      assetType: item.assetType || "ORIGINAL_PHOTOGRAPHY",
      verificationNotes: item.verificationNotes || "",
    });
    setSelectedRefs([]);
    try {
      const res = await fetch(`/api/admin/media/${item._id}`);
      const json = await res.json();
      if (json.success) {
        setSelectedRefs(json.data.references || []);
      }
    } catch {
      // ignore reference lookup errors
    }
  }

  async function handleSaveMetadata() {
    if (!selected) return;
    setSavingMeta(true);
    try {
      const res = await fetch(`/api/admin/media/${selected._id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(edit),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        toast.error(json?.error?.message || "Failed to update metadata.");
        return;
      }
      toast.success(
        "Image details saved. Edited rights information resets verification to pending."
      );
      setSelected(null);
      await fetchAll();
    } finally {
      setSavingMeta(false);
    }
  }

  async function handleVerification(
    status: "VERIFIED" | "REJECTED" | "PENDING"
  ) {
    if (!selected) return;
    setVerifying(true);
    try {
      const res = await fetch(`/api/admin/media/${selected._id}/verify`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status,
          verificationNotes: edit.verificationNotes,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        toast.error(json?.error?.message || "Verification update failed.");
        return;
      }
      toast.success(json.message || "Verification status updated.");
      setSelected(null);
      await fetchAll();
    } finally {
      setVerifying(false);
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
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="font-serif text-3xl font-semibold">Media Library</h1>
          <p className="mt-1 max-w-3xl text-sm text-[var(--text-muted)]">
            Every image records its source, creator, licence, commercial-use
            permission, asset type, and verification status. New uploads start
            as PENDING and cannot be published until a Super Admin verifies
            them.
          </p>
        </div>
        <Button asChild variant="outline">
          <Link href="/admin/media/register">
            <ClipboardList className="h-4 w-4" /> Source & Rights Register
          </Link>
        </Button>
      </div>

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

      <Card>
        <CardHeader>
          <CardTitle>Upload images with rights information</CardTitle>
        </CardHeader>
        <CardContent>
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
            className={`rounded-xl border-2 border-dashed p-5 transition-colors ${
              dragActive
                ? "border-[var(--accent-primary)] bg-[var(--bg-surface)]"
                : "border-[var(--border-strong)] bg-[var(--bg-surface)]/40"
            }`}
          >
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div>
                <Label htmlFor="media-title">Image title *</Label>
                <Input
                  id="media-title"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Descriptive title"
                  className="mt-1.5"
                />
              </div>
              <div>
                <Label htmlFor="media-alt">Alt text *</Label>
                <Input
                  id="media-alt"
                  value={altText}
                  onChange={(e) => setAltText(e.target.value)}
                  placeholder="Describe image for accessibility"
                  className="mt-1.5"
                />
              </div>
              <div>
                <Label htmlFor="media-source">Source / owner *</Label>
                <Input
                  id="media-source"
                  value={source}
                  onChange={(e) => setSource(e.target.value)}
                  placeholder="Own photography / licensed stock"
                  className="mt-1.5"
                />
              </div>
              <div>
                <Label htmlFor="media-creator">Creator / copyright owner *</Label>
                <Input
                  id="media-creator"
                  value={creator}
                  onChange={(e) => setCreator(e.target.value)}
                  placeholder="Person or organisation"
                  className="mt-1.5"
                />
              </div>
              <div>
                <Label htmlFor="media-source-url">Source URL</Label>
                <Input
                  id="media-source-url"
                  type="url"
                  value={sourceUrl}
                  onChange={(e) => setSourceUrl(e.target.value)}
                  placeholder="https://..."
                  className="mt-1.5"
                />
              </div>
              <div>
                <Label htmlFor="media-license-type">Licence type *</Label>
                <select
                  id="media-license-type"
                  value={licenseType}
                  onChange={(e) => setLicenseType(e.target.value)}
                  className="mt-1.5 flex h-10 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-3 text-sm"
                >
                  {MEDIA_LICENSE_TYPES.map((value) => (
                    <option key={value} value={value}>
                      {LICENSE_LABELS[value] ?? value}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <Label htmlFor="media-license-url">Licence URL</Label>
                <Input
                  id="media-license-url"
                  type="url"
                  value={licenseUrl}
                  onChange={(e) => setLicenseUrl(e.target.value)}
                  placeholder="https://... licence or permission"
                  className="mt-1.5"
                />
              </div>
              <div>
                <Label htmlFor="media-commercial">Commercial-use permission *</Label>
                <select
                  id="media-commercial"
                  value={commercialUse}
                  onChange={(e) => setCommercialUse(e.target.value)}
                  className="mt-1.5 flex h-10 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-3 text-sm"
                >
                  {COMMERCIAL_USE_STATUSES.map((value) => (
                    <option key={value} value={value}>
                      {value}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <Label htmlFor="media-asset-type">Asset type *</Label>
                <select
                  id="media-asset-type"
                  value={assetType}
                  onChange={(e) => setAssetType(e.target.value)}
                  className="mt-1.5 flex h-10 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-3 text-sm"
                >
                  {ASSET_TYPES.map((value) => (
                    <option key={value} value={value}>
                      {ASSET_TYPE_LABELS[value] ?? value}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <Label htmlFor="media-license">Permission notes</Label>
                <Input
                  id="media-license"
                  value={licenseInfo}
                  onChange={(e) => setLicenseInfo(e.target.value)}
                  placeholder="Licence terms or written permission reference"
                  className="mt-1.5"
                />
              </div>
              <div>
                <Label htmlFor="media-attribution">Attribution requirements</Label>
                <Input
                  id="media-attribution"
                  value={attributionRequirements}
                  onChange={(e) => setAttributionRequirements(e.target.value)}
                  placeholder="Required credit text, or 'None required'"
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

            {assetType === "AMAZON_PROVIDED_CONTENT" && (
              <div className="mt-4 rounded-lg border border-[#efb9b3] bg-[#fbe9e7] p-3 text-sm text-[#8d2820]">
                Amazon-provided content cannot be uploaded or cached in MongoDB.
                Keep it out of binary storage and follow Amazon&apos;s image
                licensing and refresh requirements.
              </div>
            )}

            <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
              <p className="text-xs text-[var(--text-muted)]">
                Drag and drop JPEG, PNG, or WebP files (max 5 MB each), or browse.
                Uploads remain pending rights verification.
              </p>
              <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-[var(--accent-primary)] px-4 py-2 text-sm font-medium text-white hover:bg-[var(--accent-primary-hover)]">
                <Upload className="h-4 w-4" />
                <span>{uploading ? "Processing & uploading..." : "Choose images"}</span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  multiple
                  disabled={uploading || assetType === "AMAZON_PROVIDED_CONTENT"}
                  onChange={(e) => handleUpload(e.target.files)}
                  className="sr-only"
                />
              </label>
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-3 sm:grid-cols-3">
        <div className="relative sm:col-span-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
          <Input
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search title, source, creator..."
            className="pl-9"
          />
        </div>
        <select
          aria-label="Filter by verification status"
          value={verificationFilter}
          onChange={(e) => {
            setVerificationFilter(e.target.value);
            setPage(1);
          }}
          className="flex h-10 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-3 text-sm"
        >
          <option value="">All verification statuses</option>
          {MEDIA_VERIFICATION_STATUSES.map((value) => (
            <option key={value} value={value}>
              {value}
            </option>
          ))}
        </select>
        <select
          aria-label="Filter by asset type"
          value={assetTypeFilter}
          onChange={(e) => {
            setAssetTypeFilter(e.target.value);
            setPage(1);
          }}
          className="flex h-10 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-3 text-sm"
        >
          <option value="">All asset types</option>
          {ASSET_TYPES.map((value) => (
            <option key={value} value={value}>
              {ASSET_TYPE_LABELS[value] ?? value}
            </option>
          ))}
        </select>
      </div>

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
          <p className="mt-2 font-medium">No matching images</p>
          <p className="mt-1 text-sm text-[var(--text-muted)]">
            Upload images above or clear the filters.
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
                    alt={item.altText || item.title || item.fileName}
                    className="h-full w-full object-cover"
                  />
                </button>
                <div className="space-y-1.5 p-3">
                  <p className="truncate text-sm font-medium">
                    {item.title || item.fileName}
                  </p>
                  <p className="truncate text-xs text-[var(--text-muted)]">
                    {item.altText || "Missing alt text"}
                  </p>
                  <div className="flex flex-wrap gap-1">
                    <span
                      className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${statusClasses(
                        item.verificationStatus
                      )}`}
                    >
                      {item.verificationStatus}
                    </span>
                    <span className="rounded-full border border-[var(--border-hairline)] px-2 py-0.5 text-[10px] text-[var(--text-muted)]">
                      {ASSET_TYPE_LABELS[item.assetType] ?? item.assetType}
                    </span>
                    <span className="rounded-full border border-[var(--border-hairline)] px-2 py-0.5 text-[10px] text-[var(--text-muted)]">
                      {item.commercialUse}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-[var(--text-muted)]">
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

      <Dialog
        open={Boolean(selected)}
        onOpenChange={(open) => !open && setSelected(null)}
      >
        <DialogContent className="max-h-[90vh] max-w-3xl overflow-y-auto">
          {selected && (
            <>
              <DialogHeader>
                <DialogTitle>Image Rights & Usage</DialogTitle>
                <DialogDescription>
                  Uploaded {formatDate(selected.createdAt)} · Original{" "}
                  {formatBytes(selected.originalSize)} → WebP {formatBytes(selected.size)} ·{" "}
                  <span className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${statusClasses(selected.verificationStatus)}`}>
                    {selected.verificationStatus}
                  </span>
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
                    <Label htmlFor="edit-title">Image title</Label>
                    <Input
                      id="edit-title"
                      value={edit.title}
                      onChange={(e) => setEdit({ ...edit, title: e.target.value })}
                      className="mt-1"
                    />
                  </div>
                  <div>
                    <Label htmlFor="edit-alt">Alt text</Label>
                    <Input
                      id="edit-alt"
                      value={edit.altText}
                      onChange={(e) => setEdit({ ...edit, altText: e.target.value })}
                      className="mt-1"
                    />
                  </div>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <Label htmlFor="edit-source">Source / owner</Label>
                      <Input
                        id="edit-source"
                        value={edit.source}
                        onChange={(e) => setEdit({ ...edit, source: e.target.value })}
                        className="mt-1"
                      />
                    </div>
                    <div>
                      <Label htmlFor="edit-creator">Creator / copyright owner</Label>
                      <Input
                        id="edit-creator"
                        value={edit.creator}
                        onChange={(e) => setEdit({ ...edit, creator: e.target.value })}
                        className="mt-1"
                      />
                    </div>
                  </div>
                  <div>
                    <Label htmlFor="edit-source-url">Source URL</Label>
                    <Input
                      id="edit-source-url"
                      type="url"
                      value={edit.sourceUrl}
                      onChange={(e) => setEdit({ ...edit, sourceUrl: e.target.value })}
                      className="mt-1"
                    />
                  </div>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <Label htmlFor="edit-license-type">Licence type</Label>
                      <select
                        id="edit-license-type"
                        value={edit.licenseType}
                        onChange={(e) =>
                          setEdit({ ...edit, licenseType: e.target.value })
                        }
                        className="mt-1 flex h-10 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-3 text-sm"
                      >
                        {MEDIA_LICENSE_TYPES.map((value) => (
                          <option key={value} value={value}>
                            {LICENSE_LABELS[value] ?? value}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <Label htmlFor="edit-commercial">Commercial use</Label>
                      <select
                        id="edit-commercial"
                        value={edit.commercialUse}
                        onChange={(e) =>
                          setEdit({ ...edit, commercialUse: e.target.value })
                        }
                        className="mt-1 flex h-10 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-3 text-sm"
                      >
                        {COMMERCIAL_USE_STATUSES.map((value) => (
                          <option key={value} value={value}>
                            {value}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                  <div>
                    <Label htmlFor="edit-license-url">Licence URL</Label>
                    <Input
                      id="edit-license-url"
                      type="url"
                      value={edit.licenseUrl}
                      onChange={(e) => setEdit({ ...edit, licenseUrl: e.target.value })}
                      className="mt-1"
                    />
                  </div>
                  <div>
                    <Label htmlFor="edit-license">Permission notes</Label>
                    <Input
                      id="edit-license"
                      value={edit.licenseInformation}
                      onChange={(e) =>
                        setEdit({ ...edit, licenseInformation: e.target.value })
                      }
                      className="mt-1"
                    />
                  </div>
                  <div>
                    <Label htmlFor="edit-attribution">Attribution requirements</Label>
                    <Input
                      id="edit-attribution"
                      value={edit.attributionRequirements}
                      onChange={(e) =>
                        setEdit({
                          ...edit,
                          attributionRequirements: e.target.value,
                        })
                      }
                      className="mt-1"
                    />
                  </div>
                  <div>
                    <Label htmlFor="edit-asset-type">Asset type</Label>
                    <select
                      id="edit-asset-type"
                      value={edit.assetType}
                      onChange={(e) => setEdit({ ...edit, assetType: e.target.value })}
                      className="mt-1 flex h-10 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-3 text-sm"
                    >
                      {ASSET_TYPES.map((value) => (
                        <option key={value} value={value}>
                          {ASSET_TYPE_LABELS[value] ?? value}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>

              <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)]/50 p-3">
                <Label htmlFor="edit-verification-notes">Verification notes</Label>
                <Textarea
                  id="edit-verification-notes"
                  value={edit.verificationNotes}
                  onChange={(e) =>
                    setEdit({ ...edit, verificationNotes: e.target.value })
                  }
                  placeholder="Record what evidence was checked (licence page, permission email, original ownership)."
                  className="mt-1.5 min-h-[64px]"
                />
                {selected.verifiedAt && (
                  <p className="mt-2 text-[11px] text-[var(--text-muted)]">
                    Last verification action: {formatDate(selected.verifiedAt)}
                  </p>
                )}
              </div>

              <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)]/50 p-3 text-xs">
                {selectedRefs.length === 0 ? (
                  <p className="flex items-center gap-1.5 text-[var(--accent-primary)]">
                    <CheckCircle2 className="h-4 w-4" /> Not currently referenced
                    by any content. Safe to delete.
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

              <div className="flex flex-wrap items-center justify-between gap-2">
                <Button
                  type="button"
                  variant="destructive"
                  disabled={selectedRefs.length > 0}
                  onClick={() => handleDelete(selected)}
                >
                  <Trash2 className="h-4 w-4" /> Delete image
                </Button>
                <div className="flex flex-wrap gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    disabled={verifying}
                    onClick={() => handleVerification("REJECTED")}
                  >
                    <XCircle className="h-4 w-4" /> Reject
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    disabled={verifying}
                    onClick={() => handleVerification("PENDING")}
                  >
                    <RotateCcw className="h-4 w-4" /> Reset pending
                  </Button>
                  <Button
                    type="button"
                    disabled={savingMeta}
                    onClick={handleSaveMetadata}
                  >
                    {savingMeta ? "Saving..." : "Save metadata"}
                  </Button>
                  <Button
                    type="button"
                    disabled={verifying}
                    onClick={() => handleVerification("VERIFIED")}
                  >
                    <ShieldCheck className="h-4 w-4" />
                    {verifying ? "Updating..." : "Verify rights"}
                  </Button>
                </div>
              </div>
              <p className="text-[11px] text-[var(--text-muted)]">
                Save metadata edits before verifying. Verification requires a
                title, alt text, source, creator, known licence, documented
                permission where applicable, and commercial use confirmed as
                allowed.
              </p>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

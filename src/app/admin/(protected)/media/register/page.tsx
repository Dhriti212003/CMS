"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, ExternalLink, Search } from "lucide-react";
import { ASSET_TYPES, MEDIA_VERIFICATION_STATUSES } from "@/config/constants";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatBytes, formatDate } from "@/lib/utils";

interface RegisterMedia {
  _id: string;
  title: string;
  originalFileName: string;
  fileName: string;
  width: number;
  height: number;
  size: number;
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
  verifiedAt: string | null;
  uploadedBy: string;
  url: string;
  createdAt: string;
  references?: Array<{ type: string; id: string; label: string }>;
}

const ASSET_TYPE_LABELS: Record<string, string> = {
  ORIGINAL_PHOTOGRAPHY: "Original photography",
  LICENSED_STOCK: "Licensed stock",
  AUTHORIZED_PRODUCT_IMAGE: "Authorized product image",
  ORIGINAL_GRAPHIC: "Original graphic",
  DECORATIVE_3D_ASSET: "Decorative 3D asset",
  AMAZON_PROVIDED_CONTENT: "Amazon-provided content",
};

export default function MediaRightsRegisterPage() {
  const [items, setItems] = useState<RegisterMedia[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [assetType, setAssetType] = useState("");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        page: String(page),
        pageSize: "50",
        q: search,
        includeReferences: "1",
      });
      if (status) params.set("verificationStatus", status);
      if (assetType) params.set("assetType", assetType);
      const res = await fetch(`/api/admin/media?${params.toString()}`);
      const json = await res.json();
      if (json.success) {
        setItems(json.data);
        setTotalPages(json.pagination.totalPages || 1);
      }
    } finally {
      setLoading(false);
    }
  }, [page, search, status, assetType]);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <Button asChild variant="ghost" size="sm" className="-ml-2 mb-1">
            <Link href="/admin/media">
              <ArrowLeft className="h-4 w-4" /> Back to Media Library
            </Link>
          </Button>
          <h1 className="font-serif text-3xl font-semibold">
            Image Source & Rights Register
          </h1>
          <p className="mt-1 max-w-3xl text-sm text-[var(--text-muted)]">
            A single audit view of every image&apos;s title, source, creator,
            licence, permission, commercial-use status, asset type, verification
            state, notes, and dimensions. A public image must be verified and
            commercial use must be allowed.
          </p>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
          <Input
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search source, creator, title..."
            className="pl-9"
          />
        </div>
        <select
          aria-label="Filter by verification status"
          value={status}
          onChange={(e) => {
            setStatus(e.target.value);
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
          value={assetType}
          onChange={(e) => {
            setAssetType(e.target.value);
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

      <Card>
        <CardHeader>
          <CardTitle>Rights register ({items.length} shown)</CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <p className="py-10 text-center text-sm text-[var(--text-muted)]">
              Loading rights register...
            </p>
          ) : items.length === 0 ? (
            <p className="py-10 text-center text-sm text-[var(--text-muted)]">
              No images match these filters.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[1100px] text-left text-xs">
                <thead className="border-b border-[var(--border-hairline)] text-[var(--text-muted)]">
                  <tr>
                    <th className="py-2 pr-3">Image</th>
                    <th className="px-3 py-2">Source / creator</th>
                    <th className="px-3 py-2">Licence / permission</th>
                    <th className="px-3 py-2">Commercial use</th>
                    <th className="px-3 py-2">Asset type</th>
                    <th className="px-3 py-2">Verification</th>
                    <th className="px-3 py-2">Details</th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((item) => (
                    <tr
                      key={item._id}
                      className="border-b border-[var(--border-hairline)] align-top last:border-0"
                    >
                      <td className="py-3 pr-3">
                        <div className="flex items-center gap-2">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={item.url}
                            alt={item.altText || item.fileName}
                            className="h-12 w-12 rounded-lg border border-[var(--border-hairline)] object-cover"
                          />
                          <div className="min-w-[140px]">
                            <p className="font-medium">
                              {item.title || item.originalFileName}
                            </p>
                            <p className="text-[11px] text-[var(--text-muted)]">
                              {item.altText || "No alt text"}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-3 py-3">
                        <p className="font-medium">
                          {item.source || "Not recorded"}
                        </p>
                        <p className="text-[11px] text-[var(--text-muted)]">
                          Creator: {item.creator || "Not recorded"}
                        </p>
                        {item.sourceUrl && (
                          <a
                            href={item.sourceUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="mt-0.5 inline-flex items-center gap-1 text-[11px] text-[var(--accent-primary)] underline"
                          >
                            Source URL <ExternalLink className="h-3 w-3" />
                          </a>
                        )}
                      </td>
                      <td className="px-3 py-3">
                        <p>{item.licenseType}</p>
                        <p className="text-[11px] text-[var(--text-muted)]">
                          {item.licenseInformation || "No permission notes"}
                        </p>
                        {item.licenseUrl && (
                          <a
                            href={item.licenseUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="mt-0.5 inline-flex items-center gap-1 text-[11px] text-[var(--accent-primary)] underline"
                          >
                            Licence URL <ExternalLink className="h-3 w-3" />
                          </a>
                        )}
                        {item.attributionRequirements && (
                          <p className="mt-1 text-[11px] text-[var(--text-muted)]">
                            Attribution: {item.attributionRequirements}
                          </p>
                        )}
                      </td>
                      <td className="px-3 py-3 font-medium">{item.commercialUse}</td>
                      <td className="px-3 py-3">
                        {ASSET_TYPE_LABELS[item.assetType] ?? item.assetType}
                      </td>
                      <td className="px-3 py-3">
                        <span className="rounded-full border border-[var(--border-hairline)] px-2 py-0.5 text-[10px] font-semibold">
                          {item.verificationStatus}
                        </span>
                        {item.verificationNotes && (
                          <p className="mt-1 max-w-[180px] text-[11px] text-[var(--text-muted)]">
                            {item.verificationNotes}
                          </p>
                        )}
                        {item.verifiedAt && (
                          <p className="mt-1 text-[11px] text-[var(--text-muted)]">
                            {formatDate(item.verifiedAt)}
                          </p>
                        )}
                      </td>
                      <td className="px-3 py-3 text-[11px] text-[var(--text-muted)]">
                        <p>
                          {item.width}×{item.height} · {formatBytes(item.size)}
                        </p>
                        <p>Uploaded {formatDate(item.createdAt)}</p>
                        <p className="mt-1">
                          Binary stored in MongoDB; not for Amazon-provided
                          content.
                        </p>
                        <div className="mt-1.5">
                          <p className="font-medium text-[var(--text-primary)]">
                            Usage references ({item.references?.length ?? 0})
                          </p>
                          {item.references && item.references.length > 0 ? (
                            <ul className="mt-0.5 space-y-0.5">
                              {item.references.map((ref) => (
                                <li key={`${ref.type}-${ref.id}`}>
                                  {ref.type}: {ref.label}
                                </li>
                              ))}
                            </ul>
                          ) : (
                            <p>Unused</p>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {totalPages > 1 && (
            <div className="mt-4 flex items-center justify-end gap-2">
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
        </CardContent>
      </Card>
    </div>
  );
}

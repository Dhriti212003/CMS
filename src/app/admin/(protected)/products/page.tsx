"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import {
  Plus,
  Search,
  Edit3,
  Copy,
  Archive,
  RotateCcw,
  Trash2,
  Eye,
  CheckCircle2,
  FileEdit,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { StatusBadge } from "@/components/shared/status-badge";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { formatDate } from "@/lib/utils";
import type { SerializedProduct } from "@/modules/products/service";
import type { SerializedCategory } from "@/modules/categories/service";

export default function AdminProductsPage() {
  const [products, setProducts] = useState<SerializedProduct[]>([]);
  const [categories, setCategories] = useState<SerializedCategory[]>([]);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [status, setStatus] = useState("");
  const [affiliateStatus, setAffiliateStatus] = useState("");
  const [sort, setSort] = useState("newest");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalRecords, setTotalRecords] = useState(0);

  const [deleteTarget, setDeleteTarget] = useState<SerializedProduct | null>(
    null
  );
  const [deleting, setDeleting] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams({
        page: String(page),
        pageSize: "15",
        sort,
      });
      if (search.trim()) qs.set("q", search.trim());
      if (categoryId) qs.set("categoryId", categoryId);
      if (status) qs.set("status", status);
      if (affiliateStatus) qs.set("affiliateStatus", affiliateStatus);

      const [prodRes, catRes] = await Promise.all([
        fetch(`/api/admin/products?${qs.toString()}`),
        fetch("/api/admin/categories?pageSize=50"),
      ]);
      const prodJson = await prodRes.json();
      const catJson = await catRes.json();

      if (prodJson.success) {
        setProducts(prodJson.data);
        setTotalPages(prodJson.pagination.totalPages || 1);
        setTotalRecords(prodJson.pagination.totalRecords || 0);
      }
      if (catJson.success) {
        setCategories(catJson.data);
      }
    } catch {
      toast.error("Failed to load products.");
    } finally {
      setLoading(false);
    }
  }, [page, search, categoryId, status, affiliateStatus, sort]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  async function handleAction(
    productId: string,
    action: "publish" | "unpublish" | "archive" | "restore" | "duplicate"
  ) {
    const res = await fetch(`/api/admin/products/${productId}/${action}`, {
      method: "POST",
    });
    const json = await res.json();
    if (!res.ok || !json.success) {
      toast.error(json?.error?.message || `Failed to ${action} product.`);
      return;
    }
    toast.success(json.message || "Product updated.");
    await loadData();
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/admin/products/${deleteTarget._id}`, {
        method: "DELETE",
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        toast.error(json?.error?.message || "Failed to delete product.");
        return;
      }
      toast.success("Product deleted permanently.");
      setDeleteTarget(null);
      await loadData();
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-serif text-3xl font-semibold">Products</h1>
          <p className="mt-1 text-sm text-[var(--text-muted)]">
            Curate, edit, publish, archive, and manage product recommendations across both Super Admins.
          </p>
        </div>
        <Link
          href="/admin/products/new"
          className="inline-flex items-center gap-2 rounded-lg bg-[var(--accent-primary)] px-4 py-2 text-sm font-medium text-white hover:bg-[var(--accent-primary-hover)]"
        >
          <Plus className="h-4 w-4" /> Add product
        </Link>
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="pt-5">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
              <Input
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="Search products..."
                className="pl-9"
              />
            </div>

            <Select
              value={categoryId}
              onChange={(e) => {
                setCategoryId(e.target.value);
                setPage(1);
              }}
              aria-label="Filter by category"
            >
              <option value="">All categories</option>
              {categories.map((c) => (
                <option key={c._id} value={c._id}>
                  {c.name}
                </option>
              ))}
            </Select>

            <Select
              value={status}
              onChange={(e) => {
                setStatus(e.target.value);
                setPage(1);
              }}
              aria-label="Filter by status"
            >
              <option value="">All statuses</option>
              <option value="DRAFT">Draft</option>
              <option value="PUBLISHED">Published</option>
              <option value="ARCHIVED">Archived</option>
            </Select>

            <Select
              value={affiliateStatus}
              onChange={(e) => {
                setAffiliateStatus(e.target.value);
                setPage(1);
              }}
              aria-label="Filter by affiliate status"
            >
              <option value="">All affiliate states</option>
              <option value="with_link">Has affiliate URL</option>
              <option value="without_link">No affiliate URL</option>
              <option value="active">Active affiliate link</option>
              <option value="inactive">Inactive affiliate link</option>
            </Select>

            <Select
              value={sort}
              onChange={(e) => setSort(e.target.value)}
              aria-label="Sort products"
            >
              <option value="newest">Recently updated</option>
              <option value="oldest">Oldest first</option>
              <option value="az">Name A–Z</option>
              <option value="za">Name Z–A</option>
              <option value="featured">Featured first</option>
            </Select>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Product catalogue ({totalRecords})</CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="space-y-3">
              {Array.from({ length: 5 }).map((_, i) => (
                <div
                  key={i}
                  className="h-14 animate-pulse rounded-lg bg-[var(--bg-surface)]"
                />
              ))}
            </div>
          ) : products.length === 0 ? (
            <p className="py-12 text-center text-sm text-[var(--text-muted)]">
              No products match these filters. Add your first product to get started.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-[var(--border-hairline)] text-xs text-[var(--text-muted)]">
                    <th className="py-2.5 pr-4">Product</th>
                    <th className="py-2.5 pr-4">Category</th>
                    <th className="py-2.5 pr-4">Status</th>
                    <th className="py-2.5 pr-4">Affiliate</th>
                    <th className="py-2.5 pr-4">Updated</th>
                    <th className="py-2.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-hairline)]">
                  {products.map((p) => (
                    <tr key={p._id}>
                      <td className="py-3 pr-4">
                        <div className="flex items-center gap-3">
                          {p.mainImageUrl ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={p.mainImageUrl}
                              alt={p.name}
                              className="h-11 w-11 shrink-0 rounded-lg object-cover"
                            />
                          ) : (
                            <div className="h-11 w-11 shrink-0 rounded-lg bg-[var(--bg-surface)]" />
                          )}
                          <div className="min-w-0">
                            <Link
                              href={`/admin/products/${p._id}/edit`}
                              className="block truncate font-medium hover:text-[var(--accent-primary)]"
                            >
                              {p.name}
                            </Link>
                            <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs text-[var(--text-muted)]">
                              <span>By {p.createdByName}</span>
                              {p.featured && (
                                <Badge variant="sienna">Featured</Badge>
                              )}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 pr-4 text-xs">{p.categoryName}</td>
                      <td className="py-3 pr-4">
                        <StatusBadge status={p.status} />
                      </td>
                      <td className="py-3 pr-4 text-xs">
                        {p.affiliate.url ? (
                          p.affiliate.isActive ? (
                            <Badge variant="success">Link active</Badge>
                          ) : (
                            <Badge variant="warning">Link paused</Badge>
                          )
                        ) : (
                          <span className="text-[var(--text-muted)]">None</span>
                        )}
                      </td>
                      <td className="py-3 pr-4 text-xs text-[var(--text-muted)]">
                        <div>{formatDate(p.updatedAt)}</div>
                        <div>by {p.updatedByName}</div>
                      </td>
                      <td className="py-3 text-right">
                        <div className="inline-flex flex-wrap items-center justify-end gap-1">
                          {p.status === "PUBLISHED" && (
                            <Link
                              href={`/products/${p.slug}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              title="View on public site"
                              className="rounded-md border border-[var(--border-hairline)] p-1.5 hover:bg-[var(--bg-surface)]"
                            >
                              <Eye className="h-3.5 w-3.5" />
                            </Link>
                          )}
                          <Link
                            href={`/admin/products/${p._id}/edit`}
                            title="Edit product"
                            className="rounded-md border border-[var(--border-hairline)] p-1.5 hover:bg-[var(--bg-surface)]"
                          >
                            <Edit3 className="h-3.5 w-3.5" />
                          </Link>
                          {p.status === "DRAFT" && (
                            <button
                              type="button"
                              title="Publish"
                              onClick={() => handleAction(p._id, "publish")}
                              className="rounded-md border border-[var(--border-hairline)] p-1.5 text-[var(--accent-primary)] hover:bg-[var(--bg-surface)]"
                            >
                              <CheckCircle2 className="h-3.5 w-3.5" />
                            </button>
                          )}
                          {p.status === "PUBLISHED" && (
                            <button
                              type="button"
                              title="Unpublish to draft"
                              onClick={() => handleAction(p._id, "unpublish")}
                              className="rounded-md border border-[var(--border-hairline)] p-1.5 hover:bg-[var(--bg-surface)]"
                            >
                              <FileEdit className="h-3.5 w-3.5" />
                            </button>
                          )}
                          {p.status !== "ARCHIVED" ? (
                            <button
                              type="button"
                              title="Archive"
                              onClick={() => handleAction(p._id, "archive")}
                              className="rounded-md border border-[var(--border-hairline)] p-1.5 hover:bg-[var(--bg-surface)]"
                            >
                              <Archive className="h-3.5 w-3.5" />
                            </button>
                          ) : (
                            <button
                              type="button"
                              title="Restore as draft"
                              onClick={() => handleAction(p._id, "restore")}
                              className="rounded-md border border-[var(--border-hairline)] p-1.5 hover:bg-[var(--bg-surface)]"
                            >
                              <RotateCcw className="h-3.5 w-3.5" />
                            </button>
                          )}
                          <button
                            type="button"
                            title="Duplicate as draft"
                            onClick={() => handleAction(p._id, "duplicate")}
                            className="rounded-md border border-[var(--border-hairline)] p-1.5 hover:bg-[var(--bg-surface)]"
                          >
                            <Copy className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            title="Delete permanently"
                            onClick={() => setDeleteTarget(p)}
                            className="rounded-md border border-[var(--border-hairline)] p-1.5 text-[#b43c32] hover:bg-[var(--bg-surface)]"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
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

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title="Delete product permanently?"
        description={`"${deleteTarget?.name}" will be permanently removed along with references in collections and articles. Shared images stay in the Media Library. Prefer archiving if you might restore it later.`}
        confirmLabel="Delete permanently"
        destructive
        loading={deleting}
        onConfirm={handleDelete}
      />
    </div>
  );
}

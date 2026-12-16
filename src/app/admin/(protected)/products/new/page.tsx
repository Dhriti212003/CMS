import Link from "next/link";
import { listAdminCategories } from "@/modules/categories/service";
import { ProductForm } from "@/components/admin/product-form";

export const dynamic = "force-dynamic";

export default async function NewProductPage() {
  const { items: categories } = await listAdminCategories({ pageSize: 50 });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-serif text-3xl font-semibold">Add Product</h1>
          <p className="mt-1 text-sm text-[var(--text-muted)]">
            Create a curated product recommendation. Affiliate URLs are optional.
          </p>
        </div>
        {categories.length === 0 && (
          <Link
            href="/admin/categories/new"
            className="rounded-lg bg-[var(--accent-secondary)] px-4 py-2 text-sm font-medium text-white"
          >
            Create a category first
          </Link>
        )}
      </div>
      <ProductForm categories={categories} />
    </div>
  );
}

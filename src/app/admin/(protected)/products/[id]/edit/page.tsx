import { notFound } from "next/navigation";
import { listAdminCategories } from "@/modules/categories/service";
import { getProductById } from "@/modules/products/service";
import { ProductForm } from "@/components/admin/product-form";

export const dynamic = "force-dynamic";

export default async function EditProductPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  try {
    const [product, cats] = await Promise.all([
      getProductById(id),
      listAdminCategories({ pageSize: 50 }),
    ]);

    return (
      <div className="space-y-6">
        <div>
          <h1 className="font-serif text-3xl font-semibold">
            Edit Product: {product.name}
          </h1>
          <p className="mt-1 text-sm text-[var(--text-muted)]">
            Protected by optimistic concurrency control so two admins never silently overwrite each other.
          </p>
        </div>
        <ProductForm initial={product} categories={cats.items} />
      </div>
    );
  } catch {
    notFound();
  }
}

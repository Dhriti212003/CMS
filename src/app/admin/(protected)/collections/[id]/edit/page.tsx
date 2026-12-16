import { notFound } from "next/navigation";
import { getCollectionById } from "@/modules/collections/service";
import { getPickerOptions } from "@/modules/settings/service";
import { CollectionForm } from "@/components/admin/collection-form";

export const dynamic = "force-dynamic";

export default async function EditCollectionPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  try {
    const [collection, pickers] = await Promise.all([
      getCollectionById(id),
      getPickerOptions(),
    ]);

    return (
      <div className="space-y-6">
        <div>
          <h1 className="font-serif text-3xl font-semibold">
            Edit Collection: {collection.title}
          </h1>
          <p className="mt-1 text-sm text-[var(--text-muted)]">
            Reorder products or update collection metadata dynamically.
          </p>
        </div>
        <CollectionForm
          initial={collection}
          availableProducts={pickers.products}
        />
      </div>
    );
  } catch {
    notFound();
  }
}

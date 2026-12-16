import { getPickerOptions } from "@/modules/settings/service";
import { CollectionForm } from "@/components/admin/collection-form";

export const dynamic = "force-dynamic";

export default async function NewCollectionPage() {
  const pickers = await getPickerOptions();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-serif text-3xl font-semibold">Create Collection</h1>
        <p className="mt-1 text-sm text-[var(--text-muted)]">
          Pair existing products together into a curated discovery collection.
        </p>
      </div>
      <CollectionForm availableProducts={pickers.products} />
    </div>
  );
}

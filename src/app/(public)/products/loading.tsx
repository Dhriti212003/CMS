export default function ProductsLoading() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <div className="mb-8 h-10 w-64 animate-pulse rounded-lg bg-[var(--bg-surface)]" />
      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 8 }).map((_, i) => (
          <div
            key={i}
            className="h-80 animate-pulse rounded-2xl bg-[var(--bg-surface)]"
          />
        ))}
      </div>
    </div>
  );
}

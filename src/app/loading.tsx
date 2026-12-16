export default function RootLoading() {
  return (
    <div
      className="mx-auto flex min-h-[60vh] max-w-6xl items-center justify-center px-4 py-16"
      role="status"
      aria-label="Loading page"
    >
      <div className="flex flex-col items-center gap-3 text-center">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-[var(--border-strong)] border-t-[var(--accent-primary)]" />
        <p className="text-sm text-[var(--text-muted)]">Loading content...</p>
      </div>
    </div>
  );
}

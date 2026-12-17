"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { RefreshCw } from "lucide-react";

export function ReadinessRefreshButton() {
  const router = useRouter();
  const [refreshing, setRefreshing] = useState(false);

  return (
    <button
      type="button"
      disabled={refreshing}
      onClick={() => {
        setRefreshing(true);
        router.refresh();
        setTimeout(() => setRefreshing(false), 600);
      }}
      className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-4 py-2 text-sm font-medium hover:bg-[var(--bg-surface)] disabled:opacity-60"
    >
      <RefreshCw className={refreshing ? "h-4 w-4 animate-spin" : "h-4 w-4"} />
      {refreshing ? "Refreshing…" : "Refresh data"}
    </button>
  );
}

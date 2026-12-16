"use client";

import { useState } from "react";
import { Share2, Check } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";

export function ShareLinkButton({ title }: { title: string }) {
  const [copied, setCopied] = useState(false);

  async function handleShare() {
    const url = window.location.href.split("#")[0];
    if (navigator.share) {
      try {
        await navigator.share({ title, url });
        return;
      } catch {
        // Fallback to copy
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      toast.success("Page link copied.");
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("Unable to copy link.");
    }
  }

  return (
    <Button type="button" variant="outline" size="sm" onClick={handleShare}>
      {copied ? (
        <Check className="h-4 w-4 text-[var(--accent-primary)]" />
      ) : (
        <Share2 className="h-4 w-4" />
      )}
      <span>{copied ? "Link copied" : "Share"}</span>
    </Button>
  );
}

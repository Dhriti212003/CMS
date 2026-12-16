"use client";

import { useState } from "react";
import { ImageIcon } from "lucide-react";

export function ImageGallery({
  images,
  altBase,
}: {
  images: string[];
  altBase: string;
}) {
  const [activeIndex, setActiveIndex] = useState(0);

  if (images.length === 0) {
    return (
      <div className="flex aspect-square w-full items-center justify-center rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-muted)]">
        <ImageIcon className="h-12 w-12" />
      </div>
    );
  }

  const activeUrl = images[activeIndex] || images[0];

  return (
    <div className="space-y-3">
      <div className="aspect-square w-full overflow-hidden rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)]">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={activeUrl}
          alt={altBase}
          className="h-full w-full object-cover"
        />
      </div>
      {images.length > 1 && (
        <div className="flex flex-wrap gap-2.5">
          {images.map((url, idx) => (
            <button
              key={`${url}-${idx}`}
              type="button"
              onClick={() => setActiveIndex(idx)}
              aria-label={`View image ${idx + 1}`}
              className={`h-16 w-16 overflow-hidden rounded-lg border-2 transition ${
                idx === activeIndex
                  ? "border-[var(--accent-primary)]"
                  : "border-[var(--border-hairline)] opacity-75 hover:opacity-100"
              }`}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={url}
                alt={`${altBase} view ${idx + 1}`}
                className="h-full w-full object-cover"
              />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

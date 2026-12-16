import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium",
  {
    variants: {
      variant: {
        default: "bg-[var(--bg-surface)] text-[var(--text-primary)] border border-[var(--border-hairline)]",
        success: "bg-[#e3f1e8] text-[#1d4c33] border border-[#b7dcc5]",
        warning: "bg-[#f9efe1] text-[#7c4b15] border border-[#ead0ad]",
        danger: "bg-[#fbe9e7] text-[#8d2820] border border-[#efb9b3]",
        accent: "bg-[#2d5a43] text-white",
        sienna: "bg-[#f6ebe4] text-[#8a4724] border border-[#e6cbbd]",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

export function Badge({ className, variant, ...props }: BadgeProps) {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />;
}

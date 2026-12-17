import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import { PAGINATION_DEFAULTS, ALLOWED_AMAZON_HOSTS } from "@/config/constants";
import { getSiteUrl } from "@/config/env";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/['’"]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 120);
}

export function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export function isValidObjectId(id: string): boolean {
  return /^[0-9a-fA-F]{24}$/.test(id);
}

export function parsePagination(
  pageParam?: string | number | null,
  pageSizeParam?: string | number | null,
  defaultSize: number = PAGINATION_DEFAULTS.PUBLIC_PAGE_SIZE
): { page: number; pageSize: number; skip: number } {
  const rawPage = Number(pageParam);
  const rawSize = Number(pageSizeParam);
  const page = Number.isFinite(rawPage) && rawPage >= 1 ? Math.floor(rawPage) : 1;
  const pageSize =
    Number.isFinite(rawSize) && rawSize >= 1
      ? Math.min(Math.floor(rawSize), PAGINATION_DEFAULTS.MAX_PAGE_SIZE)
      : defaultSize;

  return {
    page,
    pageSize,
    skip: (page - 1) * pageSize,
  };
}

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return "0 B";
  const units = ["B", "KB", "MB", "GB"];
  let idx = 0;
  let value = bytes;
  while (value >= 1024 && idx < units.length - 1) {
    value /= 1024;
    idx += 1;
  }
  return `${value.toFixed(idx === 0 ? 0 : 1)} ${units[idx]}`;
}

export function formatDate(date: Date | string | null | undefined): string {
  if (!date) return "—";
  const d = typeof date === "string" ? new Date(date) : date;
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("en-IN", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

/**
 * Validates that an affiliate URL is strictly HTTPS and points to a recognized Amazon domain.
 */
export function isValidAmazonAffiliateUrl(rawUrl: string): boolean {
  const trimmed = rawUrl.trim();
  if (!trimmed) return false;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== "https:") return false;
    const hostname = parsed.hostname.toLowerCase();
    return (ALLOWED_AMAZON_HOSTS as readonly string[]).includes(hostname);
  } catch {
    return false;
  }
}

export function isValidIsbn(rawValue: string): boolean {
  const value = rawValue.replace(/[\s-]/g, "").toUpperCase();
  if (/^\d{9}[\dX]$/.test(value)) {
    let sum = 0;
    for (let i = 0; i < 10; i += 1) {
      const digit = value[i] === "X" ? 10 : Number(value[i]);
      sum += digit * (10 - i);
    }
    return sum % 11 === 0;
  }
  if (/^\d{13}$/.test(value)) {
    let sum = 0;
    for (let i = 0; i < 12; i += 1) {
      sum += Number(value[i]) * (i % 2 === 0 ? 1 : 3);
    }
    return (10 - (sum % 10)) % 10 === Number(value[12]);
  }
  return false;
}

export function isValidExternalHttpsUrl(rawUrl: string): boolean {
  const trimmed = rawUrl.trim();
  if (!trimmed) return false;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
}

/**
 * Builds clean canonical URLs without UTM or query noise.
 */
export function buildCanonicalUrl(pathname: string): string {
  const base = getSiteUrl();
  const cleanPath = pathname.startsWith("/") ? pathname : `/${pathname}`;
  const withoutQuery = cleanPath.split("?")[0].split("#")[0];
  return `${base}${withoutQuery === "/" ? "" : withoutQuery}`;
}

/**
 * Safely serialize Mongoose lean documents for React Server/Client boundaries.
 */
export function serializeDoc<T>(doc: T): T {
  return JSON.parse(JSON.stringify(doc)) as T;
}

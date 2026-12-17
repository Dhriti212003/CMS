export const CONTENT_STATUSES = ["DRAFT", "PUBLISHED", "ARCHIVED"] as const;
export type ContentStatus = (typeof CONTENT_STATUSES)[number];

export const ADMIN_ROLES = ["SUPER_ADMIN"] as const;
export type AdminRole = (typeof ADMIN_ROLES)[number];

export const USER_STATUSES = ["ACTIVE", "DISABLED"] as const;
export type UserStatus = (typeof USER_STATUSES)[number];

export const ASSET_TYPES = [
  "ORIGINAL_PHOTOGRAPHY",
  "LICENSED_STOCK",
  "AUTHORIZED_PRODUCT_IMAGE",
  "ORIGINAL_GRAPHIC",
  "DECORATIVE_3D_ASSET",
  "AMAZON_PROVIDED_CONTENT",
] as const;
export type AssetType = (typeof ASSET_TYPES)[number];

export const MEDIA_LICENSE_TYPES = [
  "UNKNOWN",
  "ORIGINAL_WORK",
  "PUBLIC_DOMAIN",
  "CC0",
  "CC_BY",
  "CC_BY_SA",
  "COMMERCIAL_LICENSE",
  "AUTHORIZED_PERMISSION",
] as const;
export type MediaLicenseType = (typeof MEDIA_LICENSE_TYPES)[number];

export const COMMERCIAL_USE_STATUSES = [
  "ALLOWED",
  "PROHIBITED",
  "UNKNOWN",
] as const;
export type CommercialUseStatus = (typeof COMMERCIAL_USE_STATUSES)[number];

export const MEDIA_VERIFICATION_STATUSES = [
  "PENDING",
  "VERIFIED",
  "REJECTED",
] as const;
export type MediaVerificationStatus =
  (typeof MEDIA_VERIFICATION_STATUSES)[number];

export const PRODUCT_TYPES = ["GENERAL", "BOOK"] as const;
export type ProductType = (typeof PRODUCT_TYPES)[number];

export const AMAZON_PROGRAM_STATUSES = [
  "NOT_ENROLLED",
  "APPLIED",
  "ENROLLED",
] as const;
export type AmazonProgramStatus = (typeof AMAZON_PROGRAM_STATUSES)[number];

export const MEDIA_CONSTRAINTS = {
  MAX_UPLOAD_BYTES: 5 * 1024 * 1024, // 5 MB
  MAX_PROCESSED_WIDTH: 1600,
  PRODUCT_WEBP_QUALITY: 82,
  EDITORIAL_WEBP_QUALITY: 85,
  ALLOWED_MIME_TYPES: ["image/jpeg", "image/png", "image/webp"] as const,
  ALLOWED_EXTENSIONS: [".jpg", ".jpeg", ".png", ".webp"] as const,
  // MongoDB Atlas Free Tier is 512 MB total; warn well before reaching it
  STORAGE_WARNING_BYTES: 350 * 1024 * 1024,
  STORAGE_CRITICAL_BYTES: 450 * 1024 * 1024,
} as const;

export const PAGINATION_DEFAULTS = {
  PUBLIC_PAGE_SIZE: 12,
  ADMIN_PAGE_SIZE: 15,
  MAX_PAGE_SIZE: 50,
} as const;

export const SEARCH_CONSTRAINTS = {
  MAX_QUERY_LENGTH: 100,
} as const;

export const RATE_LIMIT_CONFIG = {
  LOGIN_MAX_ATTEMPTS: 10,
  LOGIN_WINDOW_MS: 15 * 60 * 1000, // 15 minutes
} as const;

export const ALLOWED_AMAZON_HOSTS = [
  "amazon.in",
  "www.amazon.in",
  "amzn.to",
  "amzn.in",
  "amazon.com",
  "www.amazon.com",
] as const;

export const HOMEPAGE_SECTION_TYPES = [
  "HERO",
  "FEATURED_CATEGORIES",
  "FEATURED_COLLECTIONS",
  "FEATURED_PRODUCTS",
  "LATEST_PRODUCTS",
  "TRENDING_PRODUCTS",
  "BUYING_GUIDES",
  "TRUST_SECTION",
] as const;
export type HomepageSectionType = (typeof HOMEPAGE_SECTION_TYPES)[number];

export const CACHE_TAGS = {
  PRODUCTS: "products",
  CATEGORIES: "categories",
  COLLECTIONS: "collections",
  ARTICLES: "articles",
  SETTINGS: "site-settings",
  HOMEPAGE: "homepage",
  MEDIA: "media",
} as const;

# System Architecture

## 1. High-Level Architecture (Modular Monolith)
```text
+-------------------------------------------------------------------+
|             Public Visitors & Two Equal Super Admins              |
+-------------------------------------------------------------------+
                                  |
                                  v
+-------------------------------------------------------------------+
|                   Single Next.js App (App Router)                 |
|                                                                   |
|  +-----------------------------+  +----------------------------+  |
|  |   Public Website Routes     |  |  Protected Admin Dashboard |  |
|  |  (Server Components + SSR)  |  |   (/admin/* + Client UI)   |  |
|  +-----------------------------+  +----------------------------+  |
|                 |                               |                 |
|                 v                               v                 |
|  +-------------------------------------------------------------+  |
|  |     Route Handlers (/api/*) & Next.js Server Components     |  |
|  +-------------------------------------------------------------+  |
|                                 |                                 |
|                                 v                                 |
|  +-------------------------------------------------------------+  |
|  |   Auth.js Session + requireSuperAdmin() + Zod Validation    |  |
|  +-------------------------------------------------------------+  |
|                                 |                                 |
|                                 v                                 |
|  +-------------------------------------------------------------+  |
|  |   Domain Service Layer (src/modules/*/service.ts)           |  |
|  |   (Products, Categories, Collections, Articles, Media,      |  |
|  |    Homepage, Settings, Affiliate, Analytics, Activity)      |  |
|  +-------------------------------------------------------------+  |
|                                 |                                 |
|                                 v                                 |
|  +-------------------------------------------------------------+  |
|  |           Mongoose ODM + Singleton Connection Pool          |  |
|  +-------------------------------------------------------------+  |
+-------------------------------------------------------------------+
                                  |
                                  v
+-------------------------------------------------------------------+
|                  MongoDB (Local or Atlas Free Tier)               |
|  Users | Products | Categories | Collections | Articles | Media   |
|  SiteSettings | ActivityLogs | RateLimitRecords | AnalyticsDaily  |
+-------------------------------------------------------------------+
```

## 2. Public & Admin Sitemaps

### Public Sitemap
- `/` — Dynamic Homepage
- `/products` — Product Listing with filters, search, sorting, pagination
- `/products/[slug]` — Product Detail & Recommendation page
- `/categories` — Active Categories overview
- `/categories/[slug]` — Category Detail with subcategories & products
- `/collections` — Published Collections listing
- `/collections/[slug]` — Curated Collection Detail
- `/blog` — Buying Guides & Articles listing
- `/blog/[slug]` — Rich-text Article Detail
- `/search` — Cross-entity search results
- `/about`, `/contact`, `/privacy-policy`, `/terms-and-conditions`, `/affiliate-disclosure` — Trust & Legal pages
- `/sitemap.xml`, `/robots.txt` — Dynamic SEO files

### Admin Sitemap
- `/admin/login` — Public login page for Super Admins
- `/admin/dashboard` — Overview & live DB metrics
- `/admin/products`, `/admin/products/new`, `/admin/products/[id]/edit`
- `/admin/categories`, `/admin/categories/new`, `/admin/categories/[id]/edit`
- `/admin/collections`, `/admin/collections/new`, `/admin/collections/[id]/edit`
- `/admin/articles`, `/admin/articles/new`, `/admin/articles/[id]/edit`
- `/admin/media` — Media library & storage monitor
- `/admin/homepage` — Homepage section configurator
- `/admin/affiliate` — Affiliate URL & feature flag management
- `/admin/analytics` — Analytics configuration & bounded event summary
- `/admin/activity` — Admin audit trail
- `/admin/settings` — Branding, navigation, SEO, legal & feature flags
- `/admin/account` — Profile & password management

## 3. Caching & Dynamic Publishing Strategy
- Public pages and data helpers use Next.js `revalidateTag` / `revalidatePath` on every admin publish, unpublish, archive, update, or settings mutation.
- Public Server Components use `export const dynamic = "force-dynamic"` or tagged caching so any change published by either Super Admin appears immediately on reload without rebuilding, committing, or restarting the server.

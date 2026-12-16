# Performance and SEO

## 1. Rendering and Data Access

- Public pages are Server Components rendered on demand; admin content changes appear immediately without rebuilding or redeploying.
- Admin pages are mostly server shells with client forms/API calls for interactive management.
- Mongoose list queries use projections that exclude large media binary buffers; binaries are fetched only when serving `/api/media/[id]`.
- Pagination and indexed MongoDB fields bound result sets for public and admin listings.
- Dashboard aggregates are computed server-side and limited to recent activity/items where appropriate.
- Search is bounded/paginated and escapes special characters safely.

## 2. Caching and Revalidation

- Mutations call cache revalidation helpers (`src/lib/cache.ts`) to refresh affected public paths/tags.
- Public routes are marked dynamic where content must reflect database changes immediately.
- No CDN or external cache is required locally; future deployment can add one without changing service logic, provided revalidation is wired.

## 3. Media Optimization

- Uploads are validated by MIME and file signature, resized and compressed with Sharp, and converted to WebP.
- Product/editorial images target compact WebP sizes; metadata tracks width, height, byte size, and alt text.
- Images are delivered from MongoDB via `/api/media/[id]` with long-lived caching appropriate to immutable media IDs.
- `next.config.ts` sets `images.unoptimized: true` because media is already optimized and served from the API route.
- Storage usage is monitored through dashboard/media/storage endpoints; free-tier limits require periodic cleanup/purging of unreferenced media.

## 4. SEO Implementation

### Metadata

- `src/lib/seo.ts` builds page metadata: title, description, canonical URL, robots directives, Open Graph, and Twitter cards.
- Site name/description/SEO defaults are editable in Website Settings.
- `NEXT_PUBLIC_SITE_URL` provides the canonical base URL; update it before production launch.

### Structured Data

- Organization and WebSite JSON-LD on the homepage.
- BreadcrumbList JSON-LD on navigable detail pages.
- Product JSON-LD intentionally omits fabricated offers, prices, or ratings.
- Article JSON-LD includes headline, description, author, publisher, and publication/update dates when available.

### Crawlability

- `src/app/sitemap.ts` includes public static routes plus active categories, published products, published collections, and published articles.
- `src/app/robots.ts` allows public pages and disallows `/admin`, `/api/admin`, and `/api/auth`, with a sitemap reference.
- Drafts, archived content, inactive categories, and draft-only media are excluded from public discovery paths.
- Canonical URLs are based on `NEXT_PUBLIC_SITE_URL` and normalized path helpers.

## 5. Analytics

- GA4 script renders only when a valid measurement ID is configured and analytics is enabled; local development can leave it blank.
- First-party analytics events are bounded/validated and summarized in admin analytics views.
- No paid analytics service or third-party tracking is required.

## 6. Performance Guardrails

- Avoid importing Node-only modules (Mongoose, Sharp, bcrypt) into Edge middleware or client bundles.
- Keep client components limited to interactive pieces; do not convert whole pages unnecessarily.
- Do not pass functions from Server Components to Client Components (see `PaginationControls` fix).
- Use `formatBytes`, projections, and bounded queries for dashboard/storage summaries.
- Optimize images through the pipeline rather than storing originals.
- Keep page payloads lean; the production build reports shared First Load JS around 103 kB and route-specific bundles as shown by `next build`.

## 7. Frontend Accessibility/Performance Checklist

- No layout shifts from missing image dimensions where metadata is available; use aspect-ratio containers for media grids.
- Lazy-load non-critical images where supported.
- Respect reduced motion.
- Avoid horizontal overflow at 320px and desktop widths.
- Verify keyboard navigation and focus visibility for dialogs, menus, forms, and admin drawer.
- Ensure `alt` text is meaningful for content images and empty/decorative icons are `aria-hidden`.

## 8. Known Trade-offs

- MongoDB Binary storage is free and simple but bounded by document size and free-tier storage; there is no CDN/object storage.
- Dynamic rendering trades some cache efficiency for immediate publishing from the shared dashboard.
- Metadata/JSON-LD avoids invented commerce claims; rich product results dependent on offers/ratings are intentionally not fabricated.
- Build emits non-blocking Auth.js `jose` Edge-runtime `CompressionStream` warnings; monitor dependency upgrades.

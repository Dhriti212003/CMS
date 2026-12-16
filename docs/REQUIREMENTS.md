# System Requirements

## 1. Functional Requirements

### 1.1 Public Website
- **FR-01**: Visitors can browse published products with server-side pagination, search, category/subcategory filtering, tag filtering, collection filtering, and sorting (Newest, Oldest, A–Z, Z–A, Featured).
- **FR-02**: Visitors can view product detail pages containing descriptions, recommendation reasons, key features, benefits, pros/cons, use cases, target audience, considerations, related content, and trust/publication dates.
- **FR-03**: Visitors can browse active categories (including hierarchy/subcategories) and published collections with ordered products.
- **FR-04**: Visitors can read buying guides/articles with sanitized rich-text rendering, table of contents, related products, and collections.
- **FR-05**: Visitors can search across products, categories, collections, and articles via `/search` with grouped results and pagination.
- **FR-06**: Visitors can view trust/legal pages (`/about`, `/contact`, `/privacy-policy`, `/terms-and-conditions`, `/affiliate-disclosure`).
- **FR-07**: Public routes must never expose `DRAFT` or `ARCHIVED` content, inactive categories, or private draft media.

### 1.2 Shared Super Admin Dashboard
- **FR-08**: Exactly two Super Admin accounts (`SUPER_ADMIN`) share equal permissions; no public registration or lower roles exist.
- **FR-09**: Both Super Admins can create, edit, preview, publish, unpublish, archive, restore, duplicate, and safely delete products, categories, collections, and articles created by either admin.
- **FR-10**: Concurrent product/collection/article editing is protected by optimistic concurrency control (`version` field) returning `409 Conflict` on stale writes.
- **FR-11**: Publishing or updating content reflects dynamically on the public site without rebuilding, committing, or restarting.
- **FR-12**: Media Library supports single/multi upload, Sharp validation/resizing/WebP conversion, alt text editing, reuse, storage usage monitoring, and reference-checked safe deletion.
- **FR-13**: Homepage Manager configures predefined sections (Hero, Featured Categories, Featured Collections, Featured Products, Latest Products, Trending Products, Buying Guides, Trust Section).
- **FR-14**: Website Settings configure branding, social links, navigation order, SEO defaults, legal copy, and feature flags (`affiliateEnabled`, `analyticsEnabled`).
- **FR-15**: Affiliate Manager tracks affiliate link coverage, validates Amazon HTTPS URLs, and toggles global/product-level affiliate visibility.
- **FR-16**: Activity History logs every important admin mutation with actor, action, resource, description, and timestamp.

## 2. Non-Functional Requirements
- **NFR-01 Zero Cost**: Strictly ₹0 development cost; zero paid APIs, SaaS storage, or paid libraries.
- **NFR-02 Security**: bcryptjs password hashing, HTTP-only Auth.js JWT sessions with `sessionVersion` invalidation, rate-limited login, Zod server-side validation, HTML sanitization (preventing XSS), magic-byte image verification, and security headers.
- **NFR-03 Performance**: Server Components for public pages, DB projections excluding media binary buffers from list queries, paginated queries, indexed MongoDB collections, and WebP compression.
- **NFR-04 Accessibility**: WCAG 2.2 AA practices (semantic HTML, keyboard navigation, focus indicators, reduced motion, accessible labels, alt text).
- **NFR-05 Responsive Design**: Mobile-first from 320px up to large desktops without horizontal overflow.

## 3. Identified Clarifications & Architectural Decisions
1. **Inactive Categories Visibility**: Disabling a category (`isActive = false`) hides it from public navigation and category listings, and also excludes products whose primary category is inactive from public product listings and direct public access (returning 404) so visibility rules remain consistent across the site.
2. **Media Privacy for Drafts**: `GET /api/media/[id]` serves images referenced by published public entities (or site branding/homepage); images only referenced by drafts or unreferenced are served only to authenticated Super Admins via `GET /api/admin/media/[id]/preview` (or authenticated session check) to prevent leaking unpublished product imagery.
3. **Auth.js v5 with Mongoose**: Because Next.js App Router middleware runs in Edge runtime by default while Mongoose requires Node.js runtime, route protection uses Edge-compatible JWT session verification in middleware/proxy paired with authoritative Node.js `requireSuperAdmin()` checks (including `sessionVersion` verification against MongoDB) in all Server Components, Server Actions, and Route Handlers.
4. **MongoDB Atlas Free Tier (512 MB)**: Product/editorial WebP targets (50–150 KB / 100–250 KB) leave headroom for ~1,500–3,000 images plus documents and indexes; storage warnings trigger at configurable thresholds (e.g., 350 MB / 450 MB).
5. **Dual Node Version / Windows Compatibility**: Local Node v26.1.0 is installed; `sharp`, `mongoose`, `next-auth`, and `vitest` versions will be chosen for clean compatibility and verified via build + test execution.

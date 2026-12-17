# API Documentation

## Conventions

- Base URL: `http://localhost:3000` locally.
- All responses are JSON.
- Authenticated admin routes require an Auth.js JWT session cookie. Authorization is enforced server-side with `requireSuperAdmin()` (including `sessionVersion` verification against MongoDB).
- Admin mutations validate input with Zod and return structured errors.
- Public routes only expose published content; drafts, archived content, inactive categories, and private draft media are excluded.

### Success Shapes

Single resource:

```json
{
  "success": true,
  "message": "Success",
  "data": {}
}
```

Paginated collection:

```json
{
  "success": true,
  "message": "Success",
  "data": [],
  "pagination": {
    "page": 1,
    "pageSize": 20,
    "totalRecords": 0,
    "totalPages": 1,
    "hasNextPage": false,
    "hasPreviousPage": false
  }
}
```

### Error Shape

```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Please check the submitted fields",
    "details": {}
  }
}
```

Common error codes/statuses: `VALIDATION_ERROR` 400, `UNAUTHORIZED` 401, `FORBIDDEN` 403, `NOT_FOUND` 404, `CONFLICT` 409, `PAYLOAD_TOO_LARGE` 413, `UNSUPPORTED_MEDIA_TYPE` 415, `RATE_LIMITED` 429, `INTERNAL_ERROR` 500.

## Authentication

| Route | Methods | Notes |
| --- | --- | --- |
| `/api/auth/[...nextauth]` | Auth.js handler | Credentials sign-in, session, CSRF, callback, and sign-out endpoints managed by Auth.js |
| `/api/admin/signout` | `POST` | Clears `authjs.session-token` and `__Secure-authjs.session-token` and returns `{ success: true }`. The admin UI then performs a full navigation to `/admin/login`. This route is outside the `/admin` middleware matcher to avoid session rotation overwriting deletion |

## Public APIs

| Route | Methods | Query/Parameters | Notes |
| --- | --- | --- | --- |
| `/api/site-settings` | `GET` | — | Public site settings/branding/feature flags |
| `/api/homepage` | `GET` | — | Published homepage section data |
| `/api/products` | `GET` | Pagination, filter, sort, search params as supported by the public listing | Published products only, active categories only |
| `/api/products/[slug]` | `GET` | — | Public product detail; 404 for drafts/archived/inactive category |
| `/api/categories` | `GET` | — | Active categories |
| `/api/categories/[slug]` | `GET` | — | Active category detail and eligible products |
| `/api/collections` | `GET` | — | Published collections |
| `/api/collections/[slug]` | `GET` | — | Published collection with ordered visible products |
| `/api/articles` | `GET` | — | Published buying guides |
| `/api/articles/[slug]` | `GET` | — | Published article with sanitized content |
| `/api/search` | `GET` | `q`, page/pagination params | Cross-entity search across products, categories, collections, and articles; regex-safe |
| `/api/media/[id]` | `GET` | — | Serves media referenced by published content/public branding only when rights are `VERIFIED`, `commercialUse=ALLOWED`, and the asset is not `AMAZON_PROVIDED_CONTENT`; otherwise public requests receive 404. Admin previews remain available |
| `/api/analytics/event` | `POST` | Event payload | First-party analytics event capture; validate and bound input; optional GA4 runs client-side when configured |

## Admin APIs

All routes below require a valid `SUPER_ADMIN` session. Admin content lists support pagination, search/filter/sort where implemented. Mutations use `version` where optimistic concurrency is required.

### Account

| Route | Methods | Purpose |
| --- | --- | --- |
| `/api/admin/account` | `GET`, `PATCH` | Read account profile; update display name |
| `/api/admin/account/password` | `PATCH` | Change password; requires current password and increments `sessionVersion` to invalidate active sessions |

### Dashboard, Activity, Storage

| Route | Methods | Purpose |
| --- | --- | --- |
| `/api/admin/dashboard` | `GET` | Content counts, media usage, recent activity, and admin summaries |
| `/api/admin/readiness` | `GET` | Database-backed Amazon Associates readiness snapshot: genuine counts excluding `sample-*`, target progress, media rights summary, checklist/blockers, and non-prediction disclaimer |
| `/api/admin/activity` | `GET` | Paginated/filterable activity history |
| `/api/admin/storage` | `GET` | MongoDB media storage summary/usage |

### Media

| Route | Methods | Purpose |
| --- | --- | --- |
| `/api/admin/media` | `GET`, `POST` | List/search media with `verificationStatus`/`assetType` filters and optional `includeReferences=1` for usage references; upload single/multiple images with rights metadata (Sharp validates magic bytes, resizes, converts to WebP, stores binary; uploads start `PENDING`; `AMAZON_PROVIDED_CONTENT` uploads are rejected) |
| `/api/admin/media/[id]` | `GET`, `PATCH`, `DELETE` | Read metadata; edit alt text/rights metadata (changing rights metadata resets verification to `PENDING`); delete only when unreferenced |
| `/api/admin/media/[id]/verify` | `POST` | Set rights verification `PENDING`, `VERIFIED`, or `REJECTED` with optional notes; `VERIFIED` requires complete source/creator/licence/commercial-use fields; records actor and timestamp |

### Categories

| Route | Methods | Purpose |
| --- | --- | --- |
| `/api/admin/categories` | `GET`, `POST` | List/create categories (hierarchy, navigation, featured, active flags) |
| `/api/admin/categories/[id]` | `GET`, `PATCH`, `DELETE` | Read/update/delete; delete is blocked when referenced or has children |

### Products

| Route | Methods | Purpose |
| --- | --- | --- |
| `/api/admin/products` | `GET`, `POST` | List with filters/search; create draft/published product |
| `/api/admin/products/[id]` | `GET`, `PATCH`, `DELETE` | Read/update (optimistic version) / safe delete |
| `/api/admin/products/[id]/publish` | `POST` | Publish |
| `/api/admin/products/[id]/unpublish` | `POST` | Unpublish to draft |
| `/api/admin/products/[id]/archive` | `POST` | Archive |
| `/api/admin/products/[id]/restore` | `POST` | Restore archived content |
| `/api/admin/products/[id]/duplicate` | `POST` | Duplicate product with new slug |

### Collections

| Route | Methods | Purpose |
| --- | --- | --- |
| `/api/admin/collections` | `GET`, `POST` | List/create collections with ordered product references |
| `/api/admin/collections/[id]` | `GET`, `PATCH`, `DELETE` | Read/update/delete |
| `/api/admin/collections/[id]/publish` | `POST` | Publish |
| `/api/admin/collections/[id]/unpublish` | `POST` | Unpublish |
| `/api/admin/collections/[id]/archive` | `POST` | Archive |
| `/api/admin/collections/[id]/restore` | `POST` | Restore |

### Articles / Buying Guides

| Route | Methods | Purpose |
| --- | --- | --- |
| `/api/admin/articles` | `GET`, `POST` | List/create articles |
| `/api/admin/articles/[id]` | `GET`, `PATCH`, `DELETE` | Read/update/delete; HTML is sanitized |
| `/api/admin/articles/[id]/publish` | `POST` | Publish |
| `/api/admin/articles/[id]/unpublish` | `POST` | Unpublish |
| `/api/admin/articles/[id]/archive` | `POST` | Archive |
| `/api/admin/articles/[id]/restore` | `POST` | Restore |

### Homepage and Settings

| Route | Methods | Purpose |
| --- | --- | --- |
| `/api/admin/homepage` | `GET`, `PATCH` | Read/save ordered homepage sections and picker selections |
| `/api/admin/settings` | `GET`, `PATCH` | Read/save branding, social links, navigation, SEO defaults, legal content (including methodology), `legalReviewedAt`, feature flags |
| `/api/admin/settings/affiliate` | `PATCH` | Update `amazonProgramStatus` (`NOT_ENROLLED | APPLIED | ENROLLED`), affiliate enable flag, disclosure, CTA label; blocks activation before enrollment and enforces truthful pre-enrollment wording plus the official statement after enrollment |
| `/api/admin/settings/analytics` | `PATCH` | Update analytics enable flag, GA4 ID, first-party counters flag |

### Affiliate

| Route | Methods | Purpose |
| --- | --- | --- |
| `/api/admin/affiliate` | `GET`, `PATCH` | Affiliate coverage list/status and product affiliate URL updates; validates Amazon HTTPS URLs and product/global activation rules |

### Analytics

| Route | Methods | Purpose |
| --- | --- | --- |
| `/api/admin/analytics` | `GET` | Analytics configuration and bounded event summary |

## Content Lifecycle and Visibility Rules

- Products, collections, and articles support draft, published, archived, and restore states.
- Public product visibility requires a published product whose primary category is active.
- Inactive categories are hidden from public navigation and listings, and products in inactive categories return 404 publicly.
- Collections display only published products that are currently publicly visible, in the configured order.
- Product publishing does not require an affiliate URL. When affiliate is disabled, links/CTAs are not emitted.
- Publishing products, articles, collections, active categories, homepage/site images, and branding enforces media gates: every referenced image must exist, be `VERIFIED`, be `ALLOWED` for commercial use, and not be `AMAZON_PROVIDED_CONTENT`.
- Publishing products also requires substantive original editorial fields (summary, overview, recommendation reason, features, strengths, limitations, use cases, target audience, considerations), source/basis information, a valid last-reviewed date, and book-specific fields for `BOOK` products. Affiliate link activation requires `affiliateSettings.amazonProgramStatus === "ENROLLED"`.
- Products, guides, collections, and active categories named/referenced with `sample-*` slug records are excluded from genuine readiness counts and surfaced as sample-content gaps.
- Readiness output is an internal checklist built from current DB records. It is not an Amazon approval probability, guarantee, or submission API.
- Mutations log activity records with actor, action, resource type/id, description, and timestamp. Password values are never logged.
- Authentication failures return a safe generic message; repeated failures are persisted in MongoDB rate-limit records and return a rate-limit message after the threshold.

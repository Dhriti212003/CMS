# Development Guide

## 1. Architecture Summary

This is a single Next.js App Router application with a modular monolith service layer.

```text
src/
  app/
    (public)/          Public pages (Server Components)
    admin/             Admin login and protected dashboard pages
    api/               Public and admin Route Handlers
    layout.tsx         Root layout, fonts, Sonner toaster
    not-found.tsx      Public 404 page
    sitemap.ts         Dynamic sitemap
    robots.ts          robots.txt
  components/
    ui/                Styled primitives (Button, Card, Dialog, etc.)
    shared/            Cross-cutting UI
    public/            Public page components
    admin/             Dashboard forms and shell
  modules/
    products/          Model, validation, service
    categories/        Model, validation, service
    collections/       Model, validation, service
    articles/          Model, validation, service
    media/             Binary storage abstraction, Sharp pipeline, rights/verification service
    users/             Admin account/password service and model
    auth/              Rate-limit model/service
    settings/          Site settings model/service/validation
    homepage/          Homepage composition helpers
    affiliate/         Affiliate validation/readiness
    analytics/         Analytics config/counters
    dashboard/         Operational summaries
    readiness/         Database-backed Amazon readiness checklist/genuine counts
    activity/          Audit logging
    search/            Cross-entity safe search
  lib/
    auth.ts            Auth.js NextAuth config with Credentials provider
    authorization.ts   requireSuperAdmin / page guards
    db.ts              Cached Mongoose connection
    errors.ts          AppError classes + API error mapping
    response.ts        Standard JSON response/pagination helpers
    sanitize.ts        HTML sanitization
    seo.ts             Metadata/JSON-LD builders
    sign-out-client.ts Client sign-out helper (API call + full navigation)
    cache.ts           Revalidation helpers
    utils.ts           Formatting and misc utilities
  config/              Constants/env validation
  middleware.ts        Protects /admin/:path* via Auth.js authorized callback
  auth.config.ts       Edge-safe Auth.js configuration
scripts/               Seed admins, settings, development content, starter taxonomy, sample-readiness backfill
tests/
  unit/                Pure utility/validation tests
  integration/         Service-level tests using a test database
  e2e/                 Playwright production-build tests
```

## 2. Request and Data Flow

1. Route Handlers validate params/body with Zod, call `requireSuperAdmin()` for admin operations, invoke module services, and return `ok`/`created`/`paginated` or `handleApiError`.
2. Services contain business rules, Mongoose queries, status transitions, optimistic concurrency checks, sanitization, media processing, and activity logging.
3. Public Server Components call read services directly for SSR and use projections to avoid loading media binary buffers.
4. Admin client pages call `/api/admin/*` endpoints; forms use local state, disable submit while saving, and display server errors.
5. Mutations revalidate affected public paths/tags so changes become visible immediately without rebuilds.

## 3. Authentication and Authorization

- Auth.js v5 uses JWT sessions and a Credentials provider (`src/lib/auth.ts`).
- Middleware (`src/middleware.ts` + `src/auth.config.ts`) is edge-safe and gates `/admin/*`; it does not connect to MongoDB.
- Every protected Server Component/Route Handler additionally calls `requireSuperAdmin()` from `src/lib/authorization.ts`, which verifies the session user's `sessionVersion` against MongoDB.
- Password changes increment `sessionVersion`, invalidating existing sessions.
- Login failures are rate-limited via persisted `RateLimitRecord` documents. Invalid credentials return a safe generic message.
- Sign-out is intentionally handled by a small client helper calling `POST /api/admin/signout`, then a full `window.location.assign("/admin/login")`. `src/app/api/admin/signout/route.ts` deletes the Auth.js session cookies. This avoids server-action POSTs being intercepted by `/admin` middleware, which can rotate the JWT and overwrite the cookie deletion.
- Do not import Node-only modules (Mongoose, bcrypt, Sharp) into the edge middleware config.

## 4. Adding a Module

1. Create `src/modules/<name>/model.ts`, `validation.ts`, `service.ts` (and `storage.ts` if binary data is involved).
2. Define indexes and timestamps; add projections for list queries.
3. Enforce business rules and reference checks in the service; do not rely on client validation.
4. Add Route Handlers under `src/app/api/admin/<name>/` and call `requireSuperAdmin()` first.
5. Add admin pages/components under `src/app/admin/(protected)/<name>/` and navigation in `AdminShell`.
6. Add public read routes/pages if needed, filtering to published/active content only.
7. Log meaningful mutations with `logActivity`.
8. Add unit/integration tests and extend E2E navigation or behavior coverage.
9. Update docs and checklist.

## 5. Validation, Errors, and Responses

- Use Zod schemas in module `validation.ts`; parse in Route Handlers/services.
- Throw `ValidationError`, `ConflictError`, `NotFoundError`, `UnauthorizedError`, `ForbiddenError`, etc. from `src/lib/errors.ts`.
- Use `handleApiError` in Route Handlers to map errors to the standard error envelope.
- Use `ok`, `created`, `paginated` from `src/lib/response.ts` for consistent responses.
- Never expose stack traces, secrets, password hashes, or raw database errors.

## 6. Concurrency and Publishing Rules

- Editable entities include a `version` field. Updates require the expected version and increment it; stale updates fail with `ConflictError` (409).
- Status transitions use dedicated service functions and route endpoints:
  - Products: draft/published/archived, restore, duplicate.
  - Collections: published/draft/archived, restore.
  - Articles: published/draft/archived, restore.
- Visibility rules:
  - Public products require `status = PUBLISHED` and an active primary category.
  - Inactive categories and their products are excluded from public lists/direct access.
  - Collections expose only published products in active categories, preserving order.
  - Draft-only/unreferenced media is served only to authenticated admins.

## 7. Media Pipeline

- `src/modules/media` abstracts storage behind an interface; default implementation stores WebP binary data and metadata in MongoDB.
- Uploads validate MIME/magic bytes, resize/compress with Sharp, convert to WebP, and store width/height/size/alt text.
- Upload limits: JPEG/PNG/WebP, max 5 MB per file.
- Media deletion is reference-checked across products, categories, collections, articles, and settings.
- Admin UI uses `MediaPickerDialog` for reuse/uploads.

## 8. Caching and SEO

- Public pages are dynamic or use tagged revalidation so admin changes appear immediately.
- SEO helpers (`src/lib/seo.ts`) build metadata, canonical URLs, Open Graph/Twitter tags, and JSON-LD without fabricating offers/ratings.
- `src/app/sitemap.ts` dynamically includes static routes, active categories, published products/collections/articles.
- `robots.ts` disallows admin/API auth routes and references sitemap.
- GA4 renders only when configured and enabled; first-party analytics endpoints are bounded.

## 9. Environment and Scripts

- All required env variables are documented in `.env.example` and `docs/LOCAL_SETUP.md`.
- `AUTH_SECRET` and `MONGODB_URI` are mandatory; missing values fail clearly.
- Use `npm.cmd` on Windows PowerShell.
- Never run `next dev` concurrently with `next build`/`next start`/Playwright production server on the same `.next` directory.

## 10. Code Style

- TypeScript strict mode; avoid `any`; prefer module service functions and explicit validation.
- Use existing UI primitives and CSS tokens; avoid inline arbitrary colors unless matching documented semantics.
- Keep client components small; mark `"use client"` only where browser APIs/state/effects are required.
- Use lucide-react icons with `aria-hidden` for decorative icons.
- Keep comments minimal and purposeful.
- Do not commit changes unless requested; never commit `.env` or secrets.

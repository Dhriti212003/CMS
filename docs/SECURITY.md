# Authentication, Security & Image Storage Plan

## 1. Authentication Design
- **Library**: Auth.js (`next-auth` v5) with `Credentials` provider and JWT session strategy stored in HTTP-only cookies.
- **Role Model**: Single role `SUPER_ADMIN`. Zero public registration routes.
- **Initialization**: `scripts/seed-admins.ts` reads credentials from environment variables (`SEED_ADMIN_1_*`, `SEED_ADMIN_2_*`) or interactive CLI prompts, hashes passwords with `bcryptjs` (cost 12), and upserts safely without printing secrets.
- **Session Invalidation**: Every user document tracks `sessionVersion: number`. Changing a password increments `sessionVersion` in MongoDB. `requireSuperAdmin()` verifies the active JWT `sessionVersion` against the database on every protected server request.
- **Rate Limiting**: `RateLimitRecord` in MongoDB tracks failed login attempts by normalized email + IP key with automatic TTL cleanup.

## 2. Security Controls
- **Input Validation**: Authoritative Zod schemas on every Route Handler and Server Action.
- **XSS Protection**: Tiptap HTML output is sanitized server-side (allowlisted tags/attributes, rejecting `javascript:`, `data:`, `vbscript:` URLs and inline event handlers).
- **Image Upload Safety**: 5 MB upload ceiling, extension check, Sharp magic-byte/metadata verification, re-encoding to WebP (stripping EXIF/embedded payloads), rejecting SVG/executables.
- **Optimistic Concurrency Control**: Products, Collections, Articles, and SiteSettings use a numeric `version` field incremented on each write; stale updates return `409 Conflict`.
- **Affiliate URL Safety**: Only `https:` URLs targeting validated Amazon domains (`amazon.in`, `www.amazon.in`, `amzn.to`, `amazon.com`, `www.amazon.com`, etc.) are accepted; `rel="sponsored noopener noreferrer"` on all outbound links.

## 3. Image Storage Strategy (`MongoDBMediaStorage`)
- **Abstraction**: `IMediaStorage` interface in `src/modules/media/storage.ts` implemented initially by `MongoDBMediaStorage`.
- **Pipeline**: Upload -> Auth check -> Size <= 5 MB -> Sharp decode & validate JPEG/PNG/WebP -> Resize max width 1600px (preserving aspect ratio, including portrait Pinterest assets) -> Convert to WebP -> Store binary `Buffer` in `Media` collection -> Return `mediaId` and `/api/media/[id]`.
- **Privacy**: Public `GET /api/media/[id]` verifies the image is referenced by at least one published/active public resource (or site branding/homepage) before serving with `Cache-Control: public, max-age=31536000, immutable` and `ETag`; draft-only media returns 404 to unauthenticated callers while authenticated admins can preview via `/api/admin/media/[id]/preview` or authenticated `/api/media/[id]`.
- **Safe Deletion**: Deleting media checks `Product`, `Category`, `Collection`, `Article`, and `SiteSettings` references and blocks with `409 Conflict` + reference details if still in use.

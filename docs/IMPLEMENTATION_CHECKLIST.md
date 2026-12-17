# Implementation Checklist

- [x] **Phase 0**: Requirements, architecture, DB design, security & image strategy, checklist
- [x] **Phase 1**: Project initialization (Next.js, TypeScript, Tailwind CSS, shadcn/ui-style primitives, DB connection, error/response/validation utilities)
- [x] **Phase 2**: Super Admin authentication, seeding script, rate limiting, account & password management
- [x] **Phase 3**: Admin dashboard shell, navigation, reusable tables/forms/dialogs/toasts
- [x] **Phase 4**: Media library, Sharp WebP pipeline, MongoDB Binary storage, storage monitor, safe deletion
- [x] **Phase 5**: Category management (hierarchy, circular checks, nav visibility, safe deletion)
- [x] **Phase 6**: Product management (draft/publish/archive/restore/duplicate, optimistic concurrency)
- [x] **Phase 7**: Collection management (ordered product references, publish/archive)
- [x] **Phase 8**: Article & buying guide management (Tiptap editor, HTML sanitization, related entities)
- [x] **Phase 9**: Public website (homepage, products, categories, collections, blog, search, trust pages)
- [x] **Phase 10**: Homepage manager & Website Settings (dynamic rendering + cache revalidation)
- [x] **Phase 11**: Affiliate readiness (disabled by default, Amazon URL validation, conditional CTA, disclosures)
- [x] **Phase 12**: SEO & analytics preparation (metadata, sitemap, robots, JSON-LD, GA4 hooks, daily counters)
- [x] **Phase 13**: Activity history logging & filtered audit UI
- [x] **Phase 14**: Testing & optimization (Vitest unit/integration, Playwright E2E, lint, typecheck, build)
- [x] **Phase 15**: Final local verification & complete documentation
- [x] **Phase 16**: Media rights verification/register, original product/book editorial gates, truthful trust/methodology content, starter Books/Gifts/Home Decor taxonomy, and database-backed Amazon readiness dashboard/API
- [x] **Phase 17**: Readiness extension tests (unit/integration/E2E), sample-rights backfill, documentation update, production build, and E2E re-verification

## Verification Notes

- Clean production build: passed, 31 static pages generated.
- TypeScript check: passed.
- ESLint: passed (non-blocking `next lint` deprecation notice).
- Vitest: 5 files / 42 tests passed (including media rights, product/book readiness, truthful affiliate wording, readiness snapshot, and sample exclusion).
- Playwright full E2E: 10 tests passed (including readiness dashboard, media rights register usage references, methodology page, and truthful pre-enrollment disclosure).
- Historical pre-extension admin auth/navigation repeat run: 12 tests passed (`--repeat-each=3`). The readiness extension's single admin workflow run passed; repeat the ×3 command after any future auth/session changes.
- Admin sign-out fix: dedicated `/api/admin/signout` route clears session cookies outside middleware; full navigation to `/admin/login`.
- E2E stability: Playwright uses production server and waits for login form hydration.
- Local readiness snapshot: media rights now 21/21 verified after generated-sample backfill; status remains `NOT_READY` because no genuine published products/guides/collections exist yet and owner-supplied legal review/contact/domain/SEO details plus sample cleanup are pending. This is an internal checklist, not an approval prediction.
- Starter taxonomy: Books, Gifts, and Home Decor categories exist as inactive drafts with no fabricated products.
- Documentation set completed under `README.md`, `docs/design/`, `docs/engineering/`, API/setup/progress/limitations docs.
- No deployment/hosting/domain/paid services included; see `KNOWN_LIMITATIONS.md`.

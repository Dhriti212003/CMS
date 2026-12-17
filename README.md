# Nook & Note — Affiliate Product Discovery Platform

A zero-cost, full-stack affiliate product discovery and editorial CMS for useful, aesthetic, affordable everyday finds. It combines a public discovery website with one shared Super Admin dashboard for exactly two equal administrators.

## Features

- Server-rendered public homepage, product catalog, categories, collections, buying guides, search, trust pages, sitemap, and robots.
- Shared Super Admin dashboard for products, categories, collections, articles, media, homepage sections, affiliate readiness, analytics, activity history, website settings, and account/password management.
- MongoDB + Mongoose persistence with WebP media stored in MongoDB Binary storage.
- Auth.js v5 credentials authentication with bcrypt password hashing, JWT sessions, `sessionVersion` invalidation, rate-limited login, and middleware protection.
- Optimistic concurrency (`version`) for editable content and safe reference-checked deletes.
- Affiliate functionality disabled by default; Amazon HTTPS URLs and visibility can be enabled only after the settings record enrollment/approval, with official wording enforced after enrollment and truthful future/conditional wording required before it.
- Media rights verification workflow: source, creator, licence, commercial-use permission, asset type, verification notes/actor/date, publication gating, and a searchable Image Source & Rights Register with usage references. Amazon-provided content is rejected from MongoDB binary storage.
- Original editorial readiness: General/Book product types with validated book details and ISBN checksums, source/basis information, last-reviewed dates, and publication gates requiring substantive original editorial fields plus verified commercial-use images.
- Database-backed Amazon Associates readiness dashboard at `/admin/readiness` showing genuine counts excluding `sample-*` entries, media-rights status, trust/legal gaps, SEO/link checks, and explicit non-prediction disclaimer.
- Truthful trust and legal foundations including `/methodology`, factual editorial review date, pre-enrollment affiliate disclosure, and inactive Books/Gifts/Home Decor starter categories awaiting genuine content.
- Vitest unit/integration tests and Playwright E2E tests against a production build.

## Technology Stack

| Layer | Choice |
| --- | --- |
| Framework | Next.js 15 App Router, React 19, TypeScript |
| Styling | Tailwind CSS v4, shadcn/ui-style primitives, Radix UI |
| Database | MongoDB with Mongoose |
| Auth | Auth.js (`next-auth` v5 beta), bcryptjs |
| Media | Sharp, MongoDB Binary/GridFS-compatible storage abstraction |
| Editor | Tiptap, sanitize-html |
| Validation | Zod |
| Testing | Vitest, Playwright |
| Notifications | Sonner |

## Quick Start

Prerequisites: Node.js 20+ (verified on Node 26.1.0), npm, and MongoDB reachable at `127.0.0.1:27017` or a MongoDB Atlas free-tier URI.

```powershell
npm.cmd install
Copy-Item .env.example .env
# Edit .env: set AUTH_SECRET, MONGODB_URI, and SEED_ADMIN_1_* / SEED_ADMIN_2_*
npm.cmd run seed:settings
npm.cmd run seed:admins
# Optional sample content for local review
npm.cmd run seed:dev
# Existing databases: backfill verified rights metadata for generated sample graphics
npm.cmd run backfill:readiness
# Create inactive Books, Gifts, and Home Decor draft categories
npm.cmd run seed:taxonomy
npm.cmd run dev
```

Open `http://localhost:3000` for the public site and `http://localhost:3000/admin/login` for the dashboard. Admin credentials are only the values configured in `.env`; no credentials are committed to the repository.

For detailed setup, production local runs, and troubleshooting, see [docs/LOCAL_SETUP.md](docs/LOCAL_SETUP.md).

## Scripts

| Command | Purpose |
| --- | --- |
| `npm.cmd run dev` | Start the local Next.js development server |
| `npm.cmd run build` | Production build |
| `npm.cmd run start` | Start the production server on port 3000 |
| `npm.cmd run typecheck` | TypeScript check without emit |
| `npm.cmd run lint` | ESLint via Next.js |
| `npm.cmd test` | Run Vitest unit and integration tests |
| `npm.cmd run test:e2e` | Run Playwright E2E tests (starts production server if free) |
| `npm.cmd run seed:settings` | Initialize the singleton site settings document |
| `npm.cmd run seed:admins` | Create/update the two configured Super Admin accounts |
| `npm.cmd run seed:dev` | Seed clearly labeled sample public content |
| `npm.cmd run seed:dev:clean` | Clear development content before reseeding |
| `npm.cmd run backfill:readiness` | Backfill rights metadata/verification for generated sample graphics, sample product fields, and truthful legal defaults without fabricating a legal review date |
| `npm.cmd run seed:taxonomy` | Create/update inactive Books, Gifts, and Home Decor starter categories |

## Local Verification

Before running E2E, stop any `next dev` process so Playwright does not reuse a development server. Then:

```powershell
npm.cmd run typecheck
npm.cmd run lint
npm.cmd test
npm.cmd run build
npx.cmd playwright test --reporter=line
```

Verified baseline: 5 Vitest files / 42 tests passing and 10 Playwright tests passing, with a clean production build (31 static pages generated). The readiness snapshot in local development intentionally reports `NOT_READY` while genuine content and owner-supplied trust details are still missing.

## Documentation

- [Local Setup](docs/LOCAL_SETUP.md)
- [Project Overview](docs/PROJECT_OVERVIEW.md)
- [Architecture](docs/ARCHITECTURE.md)
- [Database Design](docs/DATABASE_DESIGN.md)
- [API Documentation](docs/API_DOCUMENTATION.md)
- [Security](docs/SECURITY.md)
- [Design System](docs/design/DESIGN_SYSTEM.md)
- [UX Architecture](docs/design/UX_ARCHITECTURE.md)
- [Page Specifications](docs/design/PAGE_SPECIFICATIONS.md)
- [Component Library](docs/design/COMPONENT_LIBRARY.md)
- [Development Guide](docs/engineering/DEVELOPMENT_GUIDE.md)
- [Testing Strategy](docs/engineering/TESTING_STRATEGY.md)
- [Performance and SEO](docs/engineering/PERFORMANCE_AND_SEO.md)
- [Operations Runbook](docs/engineering/OPERATIONS_RUNBOOK.md)
- [Agent Progress](docs/AGENT_PROGRESS.md)
- [Known Limitations](docs/KNOWN_LIMITATIONS.md)
- [Implementation Checklist](docs/IMPLEMENTATION_CHECKLIST.md)

## Security and Cost Notes

- Never commit `.env`, real admin passwords, or secrets. Rotate `AUTH_SECRET` and admin credentials if exposed.
- Do not run `next dev` concurrently with `next build`/`next start`; both write to `.next`.
- No paid APIs, SaaS storage, paid libraries, deployment, hosting, or domain services are required for local operation. Affiliate links remain disabled until explicitly configured.

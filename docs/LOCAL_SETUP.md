# Local Setup Guide

## 1. Prerequisites

- Windows PowerShell (PowerShell 5.1 verified), macOS, or Linux shell.
- Node.js 20 or newer. The verified environment uses Node.js `v26.1.0` and npm `11.13.0`.
- MongoDB running locally on `127.0.0.1:27017`, or a free MongoDB Atlas connection string.
- No paid services, external storage, or hosted CMS are required.

## 2. Install Dependencies

```powershell
npm.cmd install
```

On Windows PowerShell, prefer `npm.cmd` if script execution policy blocks `npm.ps1`.

## 3. Configure Environment Variables

Copy `.env.example` to `.env` and fill in real local values:

```env
MONGODB_URI=mongodb://127.0.0.1:27017/affiliate_discovery_cms
AUTH_SECRET=<generate a strong random secret>
NEXT_PUBLIC_SITE_URL=http://localhost:3000
NEXT_PUBLIC_GA_MEASUREMENT_ID=
SEED_ADMIN_1_NAME=Admin One
SEED_ADMIN_1_EMAIL=admin1@example.test
SEED_ADMIN_1_PASSWORD=<strong unique password>
SEED_ADMIN_2_NAME=Admin Two
SEED_ADMIN_2_EMAIL=admin2@example.test
SEED_ADMIN_2_PASSWORD=<strong unique password>
```

Generate `AUTH_SECRET` with `npx auth secret` or `openssl rand -base64 32`. Use two distinct, strong passwords. Never commit `.env`.

## 4. Initialize the Database

Start MongoDB first, then run:

```powershell
npm.cmd run seed:settings
npm.cmd run seed:admins
```

Optional sample content for visual review:

```powershell
npm.cmd run seed:dev
```

For existing local databases that predate the media-rights/editorial-readiness schema, backfill generated sample graphics and sample product fields without inventing genuine content or a legal review date:

```powershell
npm.cmd run backfill:readiness
```

Create the three focus starter categories as inactive drafts:

```powershell
npm.cmd run seed:taxonomy
```

Books, Gifts, and Home Decor remain inactive until genuine, independently researched recommendations exist. Amazon-provided content is rejected from MongoDB binary storage and must never be fabricated or cached.

To reset development content before reseeding:

```powershell
npm.cmd run seed:dev:clean
```

The admin accounts are created only from the `SEED_ADMIN_*` values. The application enforces exactly two active `SUPER_ADMIN` users and does not expose public registration.

## 5. Run the Application

### Development

```powershell
npm.cmd run dev
```

Public site: `http://localhost:3000`  
Admin login: `http://localhost:3000/admin/login`

### Production Build Locally

Stop every development server first. Verify port 3000 is free, then run:

```powershell
if (Test-Path .next) { Remove-Item .next -Recurse -Force }
npm.cmd run build
npm.cmd run start
```

Do not run `next dev` while building or starting production. Both use `.next`; a concurrent dev server can mutate build output and produce a production `EvalError: Code generation from strings disallowed for this context` or a `/_not-found` build invariant.

## 6. Verification Commands

```powershell
npm.cmd run typecheck
npm.cmd run lint
npm.cmd test
npx.cmd playwright test --reporter=line
```

Playwright starts `next start` automatically if port 3000 is free. Ensure a development server is not already listening on port 3000.

Verified results for the completed baseline:

- TypeScript: passed
- ESLint: passed
- Vitest: 5 files, 42 tests passed
- Production build: clean build, 31 static pages generated
- Playwright full E2E: 10 tests passed
- Local readiness snapshot: database-backed, `NOT_READY` with explicit genuine-content, trust/legal, SEO/domain, contact, and sample-content gaps (sample content excluded from genuine counts)

## 7. Common Tasks

### Add a new admin section

1. Add the page under `src/app/admin/(protected)/`.
2. Add the admin navigation item in `src/components/admin/admin-shell.tsx`.
3. Add API route handlers under `src/app/api/admin/` using `requireSuperAdmin()`.
4. Implement validation and business logic in `src/modules/<module>/`.
5. Add unit/integration tests and an E2E navigation assertion if user-facing.
6. Update the relevant docs.

### Reset local sample content

```powershell
npm.cmd run seed:dev:clean
npm.cmd run seed:dev
```

### Clear a stale build

```powershell
Get-CimInstance Win32_Process | Where-Object { $_.CommandLine -match 'next dev' } |
  ForEach-Object { taskkill /PID $_.ProcessId /T /F }
if (Test-Path .next) { Remove-Item .next -Recurse -Force }
npm.cmd run build
```

## 8. Troubleshooting

| Symptom | Likely cause | Resolution |
| --- | --- | --- |
| Production returns 500 with `EvalError` | A dev server mutated `.next` concurrently | Stop dev servers, delete `.next`, rebuild, start production |
| Build fails with `Invariant: no direct app page entry found for /_not-found` | Concurrent dev/build writing `.next` or stale build output | Stop dev, remove `.next` and `tsconfig.tsbuildinfo`, rebuild |
| Playwright timeouts on admin pages | Playwright reused a running `next dev` server | Kill port 3000/dev server; rerun against production |
| Login fields not ready | React hydration race in a test | Tests wait for `form[data-hydrated="true"]`; do not remove that wait |
| Sign-out stays on dashboard | Middleware reissued a rotated JWT during a server action | Use the `/api/admin/signout` route via `signOutClient()`; it clears the session cookie outside middleware |
| MongoDB connection error | MongoDB not running or bad `MONGODB_URI` | Start MongoDB or correct `.env`; check `127.0.0.1:27017` |
| `jose` CompressionStream warnings during build | Auth.js Edge-runtime compatibility warning | Non-blocking; build still succeeds. Track Auth.js/Next.js updates |
| `next lint` deprecation notice | Next.js 16 migration notice | Non-blocking; lint still passes |
| Slow file operations | Workspace stored in OneDrive | Exclude `node_modules`/`.next` from sync or use a local non-synced folder |

## 9. Environment and Cost Constraints

- Affiliate features remain disabled by default; products can be published without affiliate URLs.
- Google Analytics is optional and only rendered when configured.
- Media files are converted to WebP and stored in MongoDB Binary storage; monitor storage usage in the admin dashboard/media library.
- Keep MongoDB documents and media within the local disk or Atlas free-tier limits; see `docs/KNOWN_LIMITATIONS.md`.

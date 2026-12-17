# Testing Strategy

## 1. Test Pyramid

| Layer | Tool | Location | Purpose |
| --- | --- | --- | --- |
| Unit | Vitest | `tests/unit/` | Pure utility and validation behavior |
| Integration | Vitest + MongoDB | `tests/integration/` | Service-layer business rules, auth/security, media, content workflows |
| End-to-end | Playwright | `tests/e2e/` | Production build auth, navigation, public rendering, search, responsive behavior |
| Static checks | TypeScript + ESLint | Repository | Type safety and lint |
| Build check | Next.js | Repository | Production compilation/tracing of all routes |

## 2. Commands

```powershell
npm.cmd run typecheck
npm.cmd run lint
npm.cmd test
npm.cmd run build
npx.cmd playwright test --reporter=line
```

Optional focused runs:

```powershell
npx.cmd vitest run tests/unit/utils.test.ts
npx.cmd vitest run tests/integration/content-workflow.test.ts
npx.cmd playwright test tests/e2e/admin-workflow.spec.ts --reporter=line
npx.cmd playwright test tests/e2e/admin-workflow.spec.ts --repeat-each=3 --reporter=line
```

## 3. Prerequisites for Tests

- MongoDB must be running and reachable via `MONGODB_URI`.
- `.env` must include valid `AUTH_SECRET` and both `SEED_ADMIN_1_*` and `SEED_ADMIN_2_*` credentials.
- Seed settings/admin accounts and sample content before E2E:

```powershell
npm.cmd run seed:settings
npm.cmd run seed:admins
npm.cmd run seed:dev
```

- **Stop any `next dev` server before build/E2E.** Playwright's `webServer` config starts `npm.cmd run start` and reuses an existing server on port 3000 when `reuseExistingServer` is true. A dev server can both slow tests and mutate `.next`.
- The production Playwright webServer uses `next start`; ensure `.next` was built from current source.

## 4. Existing Coverage

### Unit

- `tests/unit/utils.test.ts` — formatting, slugs, canonical URLs, ISBN-10/ISBN-13 checksum validation, misc utilities.
- `tests/unit/validation.test.ts` — validation helpers, product/book/ISBN schema rules, truthful pre/post-enrollment affiliate settings, and Amazon/affiliate URL rules.

### Integration

- `tests/integration/content-workflow.test.ts`
  - Product draft/publish/archive lifecycle.
  - Publishing without affiliate URL.
  - Optimistic concurrency conflict on stale product updates.
  - Category deletion protection and inactive-category visibility.
  - Ordered collection visibility and hidden products.
  - Search visibility and hostile query character handling.
  - Sharp WebP pipeline, metadata, and media reference protection.
- `tests/integration/security-affiliate.test.ts`
  - bcrypt password storage/no hash exposure.
  - Password change validation and `sessionVersion` increment.
  - Login rate limiting persistence/expiry.
  - Affiliate disabled by default, safe Amazon HTTPS validation, blocking activation before `ENROLLED`, and allowing activation only after enrollment is recorded.
- `tests/integration/readiness.test.ts`
  - Product/book editorial readiness issue detection.
  - Media rights verification requirement, unverified publication blocking, metadata-edit verification reset, and rejection flow.
  - Database-backed readiness snapshot counts, target progress, sample exclusion, genuine gap detection, and non-prediction disclaimer.

### E2E (`tests/e2e`)

- `admin-workflow.spec.ts`
  - Admin route protection/redirects.
  - Invalid credential generic alert.
  - Both seeded Super Admins sign in, share workspace, sign out, and sign in as the second admin.
  - Navigation to every operational admin section (including readiness and media rights register) with heading/no-overflow checks.
  - Database-backed Amazon readiness page content/checklist/disclaimer and media rights register usage-reference rendering.
- `public-site.spec.ts`
  - Homepage identity/navigation/affiliate-safe CTAs.
  - Main browsing and trust pages (including `/methodology`) without horizontal overflow.
  - Seeded products/categories/collections/guides display, truthful pre-enrollment disclosure, and no sponsored links while disabled.
  - Search relevance and hostile query handling.
  - Narrow mobile viewport usability.

## 5. Verified Results

Latest completed verification:

- Typecheck: passed.
- Lint: passed.
- Vitest: **5 files, 42 tests passed**.
- Clean production build: passed, **31 static pages generated**.
- Playwright full E2E: **10 tests passed** (includes readiness page and media rights register checks).
- Repeated `admin-workflow` × 3 was previously verified at 12 tests before the readiness extension; the extension's single full admin workflow run (5 tests) passed. Re-run the ×3 command after future auth/session changes.

## 6. E2E Stability Rules

1. **Production server only**: stop dev; use Playwright's `npm.cmd run start`.
2. **Hydration wait**: after `goto("/admin/login")`, wait for `form[data-hydrated="true"]` before filling/clicking. This prevents pre-hydration native form submission.
3. **Sign-out**: use the admin UI Sign out button. It calls `/api/admin/signout` and performs a full navigation; tests then wait for `/admin/login`.
4. **No debug specs/artifacts**: remove temporary debug specs and `test-results/` before finishing.
5. **Seed credentials**: tests skip when `SEED_ADMIN_*` credentials are absent; do not treat skipped tests as coverage.
6. **Repeated runs**: use `--repeat-each=3` when changing auth/session or navigation code.
7. **One worker**: config uses `workers: 1` to avoid DB/session race noise.
8. **Timeouts**: default test timeout 30s; avoid unnecessary waits or timeouts. If a navigation hangs, check server mode and open handles first.
9. **Console auth errors**: an `[auth][error] CredentialsSignin` line during the invalid-credentials test is expected.

## 7. Adding Tests

- Add unit tests for pure helpers and validation edge cases.
- Add integration tests for service rules: visibility, status transitions, concurrency conflicts, reference protection, auth/rate-limit, sanitization, media, analytics.
- Add/extend Playwright tests for critical user journeys and responsive overflow.
- Prefer accessible locators (`getByRole`, `getByLabel`) and user-visible assertions.
- For new admin forms, assert create/edit/validation feedback and check activity/audit where applicable.
- Keep tests deterministic; clean or use unique fixtures to avoid cross-run conflicts.
- Update this document and `docs/AGENT_PROGRESS.md` after coverage changes.

# Operations Runbook (Local)

This project is not deployed or hosted as part of the current scope. This runbook covers safe local operation, seeding, verification, backup, and troubleshooting.

## 1. Standard Local Start

```powershell
# 1. Confirm MongoDB is running on 127.0.0.1:27017 or .env points to Atlas
npm.cmd run seed:settings
npm.cmd run seed:admins
npm.cmd run seed:dev
# Existing databases generated before readiness fields existed:
npm.cmd run backfill:readiness
npm.cmd run seed:taxonomy
npm.cmd run dev
```

- Public site: `http://localhost:3000`
- Admin: `http://localhost:3000/admin/login`

## 2. Production-Mode Local Run

Stop all dev servers first:

```powershell
Get-CimInstance Win32_Process |
  Where-Object { $_.CommandLine -match 'next dev|npm-cli\.js"? run dev' } |
  ForEach-Object { taskkill /PID $_.ProcessId /T /F }
Start-Sleep -Seconds 2
Get-NetTCPConnection -LocalPort 3000 -State Listen -ErrorAction SilentlyContinue
```

Then build and start:

```powershell
if (Test-Path .next) { Remove-Item .next -Recurse -Force }
if (Test-Path tsconfig.tsbuildinfo) { Remove-Item tsconfig.tsbuildinfo -Force }
npm.cmd run build
npm.cmd run start
```

## 3. Release/Verification Checklist

```powershell
npm.cmd run typecheck
npm.cmd run lint
npm.cmd test
npm.cmd run build
$c = Get-NetTCPConnection -LocalPort 3000 -State Listen -ErrorAction SilentlyContinue
if ($c) { "Port 3000 busy: PID $($c.OwningProcess)" } else { "Port 3000 free" }
npx.cmd playwright test --reporter=line
```

Expected: typecheck/lint clean, 42 Vitest tests pass, build succeeds with 31 static pages generated, and 10 Playwright tests pass. Check `/admin/readiness` after seeding: local sample data may legitimately leave status `NOT_READY` until genuine content and owner-supplied trust details exist.

Admin auth stability check (when touching auth/session/navigation):

```powershell
npx.cmd playwright test tests/e2e/admin-workflow.spec.ts --repeat-each=3 --reporter=line
```

Expected: 15 tests pass (5 tests × 3 repeats).

## 4. Seeding and Reset

| Task | Command |
| --- | --- |
| Initialize singleton site settings | `npm.cmd run seed:settings` |
| Create/update the two Super Admins from env | `npm.cmd run seed:admins` |
| Seed sample public content | `npm.cmd run seed:dev` |
| Clear and reseed sample content | `npm.cmd run seed:dev:clean` |
| Backfill rights metadata for generated sample graphics, sample product fields, and truthful defaults without fabricating legal review | `npm.cmd run backfill:readiness` |
| Create/update inactive Books, Gifts, and Home Decor starter categories | `npm.cmd run seed:taxonomy` |

Never use production/real credentials in seed env for shared environments. Credentials live only in `.env` and are never committed.

## 5. Database Backup and Restore (Local)

If `mongodump`/`mongorestore` are installed:

```powershell
mongodump --uri="mongodb://127.0.0.1:27017/affiliate_discovery_cms" --out=".\backups\mongodb"
mongorestore --uri="mongodb://127.0.0.1:27017/affiliate_discovery_cms" ".\backups\mongodb\affiliate_discovery_cms"
```

For Atlas free tier, use Atlas export/import or `mongodump`/`mongorestore` with the Atlas URI. Do not commit database dumps or `.env`.

## 6. Media and Storage Operations

- Uploads are validated/converted to WebP and stored in MongoDB Binary storage.
- Delete unreferenced media from Media Library to reclaim space.
- Dashboard shows estimated media bytes and file count.
- `/api/admin/storage` provides storage totals.
- Ensure backups include media documents/binary data.
- Respect MongoDB document size limits and free-tier storage; avoid storing originals or very large files.

## 7. Account Operations

- Both Super Admins have equal permissions and can edit content created by the other.
- There is no self-service role assignment or public registration.
- To rotate a password, sign in and change it under `/admin/account` (requires current password). Changing password increments `sessionVersion` and invalidates existing sessions.
- If an admin account is lost, update the `SEED_ADMIN_*` env values and rerun `npm.cmd run seed:admins`; verify no extra active Super Admin exists (system rule is exactly two).
- To sign out safely, use the Sign out button. It clears `authjs.session-token`/`__Secure-authjs.session-token` through `/api/admin/signout` and navigates to `/admin/login`.

## 8. Revalidation and Publishing

- Publishing/unpublishing/archiving/restoring or saving settings triggers public revalidation.
- No rebuild or restart is required for content changes.
- If a change does not appear, confirm the mutation succeeded, check API response, and verify the entity meets visibility rules (published, active category, etc.).

## 9. Incident Troubleshooting

### Stale `.next` / production 500

1. Stop dev and production processes.
2. Delete `.next` and `tsconfig.tsbuildinfo`.
3. Rebuild and start.

### Build `/_not-found` invariant

Usually caused by concurrent `.next` writes or stale partial output. Stop all Next processes, delete `.next`, rebuild.

### Playwright timeouts

Check whether port 3000 is a dev server. Stop it and rerun. Confirm `.env` seed credentials work and `form[data-hydrated="true"]` is present. Avoid running E2E while editing files/builds.

### Auth/sign-out regression

Confirm `src/lib/sign-out-client.ts` posts to `/api/admin/signout`, the route clears both session cookie names, and `AdminShell`/account page use the helper. Rerun admin E2E ×3.

### MongoDB unavailable

Start MongoDB service or fix `MONGODB_URI`; verify `Test-NetConnection 127.0.0.1 -Port 27017`.

### Build warnings

`jose` Edge `CompressionStream`/`DecompressionStream` warnings and `next lint` deprecation notices are non-blocking. Do not suppress errors; re-check after dependency upgrades.

## 10. Cleanup Before Handoff

- Remove temporary debug specs and `test-results/`.
- Do not leave `next dev` or production servers running unless requested.
- Ensure `git status` contains only intended source/docs changes; never commit `.env` or secrets.

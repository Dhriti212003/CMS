# Known Limitations and Out-of-Scope Items

## 1. Deployment and Hosting

- The application is verified locally only. There is no production deployment, hosting configuration, domain, DNS, TLS certificate, CDN, or managed database provisioning.
- No paid services, SaaS storage, paid APIs, or paid libraries are used or required for local operation.
- MongoDB Atlas free tier is supported by URI, but production sizing, backups, monitoring, and uptime guarantees are not configured.

## 2. Affiliate Functionality

- Affiliate links are **disabled by default**. Products can be created and published without affiliate URLs.
- Only Amazon HTTPS URL validation/readiness is implemented; there is no Amazon Associates API integration, PA-API metadata fetching, automatic link health checking, price/availability sync, or automatic disclosure compliance review.
- Global affiliate activation and per-product link activation require the site settings programme status to be recorded as `ENROLLED`. Before enrollment, settings/UI require truthful future/conditional disclosure wording and block present-tense Associate earnings claims. After enrollment, the official disclosure statement is required. Users must only set `ENROLLED` after Amazon actually accepts/approves the account.
- The `/admin/readiness` dashboard is an internal preparation checklist derived from database records. It does not predict, estimate, or guarantee Amazon approval and does not submit an application. Amazon decides eligibility and programme acceptance.
- Affiliate CTAs/links render only when global settings and product settings are enabled and valid. Disclosure content is always available, and product pages render disclosure context even while links are disabled.
- Account owners must review/finalize legal and affiliate disclosure pages, supply a real monitored contact email, and record an honest `legalReviewedAt` date before any public launch. No legal review date is fabricated by the app or seed/backfill scripts.

## 3. Accounts and Authentication

- Exactly two equal `SUPER_ADMIN` accounts are supported; there are no lower roles, granular permissions, teams, invitations, or self-service registration.
- There is no email verification, forgot-password email flow, social login, MFA, or account recovery UI beyond rerunning the seed script with updated env credentials.
- Password changes require the current password and invalidate sessions via `sessionVersion`; there is no password history or forced-expiry policy.
- Login rate limiting is persisted in MongoDB, not in a distributed cache; behavior is per database deployment.
- Sign-out relies on clearing the Auth.js session cookie through `/api/admin/signout`. If Auth.js cookie naming/configuration changes, update both `src/app/api/admin/signout/route.ts` and related tests.

## 4. Commerce and Customer Features

- There is no cart, checkout, payment processing, order management, shipping, returns, or customer account system.
- The platform is an editorial/affiliate discovery layer; transactions occur on the retailer site.

## 5. Media and Storage

- Media is processed to WebP and stored in MongoDB Binary storage. MongoDB's document size limit applies; although the storage layer is abstracted for future migration, no S3/Cloudinary/paid object storage or CDN is configured.
- Free-tier/self-hosted storage limits apply; dashboard/media/storage provide estimates, but there is no automated archival or background cleanup job.
- Uploads are limited to JPEG/PNG/WebP and 5 MB per file; unsupported formats and malicious files are rejected.
- There is no image crop editor or AI alt-text generation; alt text is entered by admins.
- Every upload starts `PENDING` and requires manual rights verification (`VERIFIED`/`REJECTED`) with complete source, creator, licence, and commercial-use metadata. Editing rights metadata resets verification to `PENDING`. There is no automated rights-clearance, reverse-image search, or licence purchase workflow.
- Public media delivery requires verified commercial-use rights and refuses `AMAZON_PROVIDED_CONTENT`; Amazon-provided content cannot be uploaded/cached in MongoDB binary storage. Future Amazon integrations would need to reference authorized images under Amazon's licensing and refresh rules instead.
- The backfill script can verify only clearly sample/generated development graphics; non-sample uploads remain pending manual rights verification.

## 6. Content and Editorial

- Rich-text content supports documented Tiptap features; complex embeds/custom shortcodes are not implemented.
- HTML is sanitized server-side; unsafe or unsupported HTML is stripped.
- Collection/Homepage ordering is manual/structured; no drag-and-drop arbitrary schema builder beyond predefined Homepage Manager section types.
- No multi-language, localization, multi-currency, or regional catalog support.
- No real-time collaborative editing/presence; concurrent edits are protected by optimistic concurrency conflict errors rather than live co-editing.
- No content scheduling/automatic future publish; status changes are immediate.
- The CMS provides the structure and publication gates for original readiness—not the actual genuine inventory. Current local targets (30 genuine recommendations, 15 original guides, 9 genuine collections, Books/Gifts/Home Decor content) cannot be filled by fabricated content. Owner-supplied research, truthful editorial copy, real product information, licensed/authorized imagery, and real contact/operator details remain necessary.
- Books, Gifts, and Home Decor starter categories are created inactive as drafts; there is no auto-creation of products, prices, ratings, reviews, or testing claims.
- Product book fields support General and Book types with ISBN checksum validation; no book metadata API lookup, cover fetching, availability checks, or automatic edition verification is included.
- The readiness checklist uses simple local link/path checks (published content/legal/footer links) and count/field/media/settings checks; it is not a full crawler, accessibility audit, legal compliance certification, or duplicate-content analysis.

## 7. SEO, Analytics, and Integrations

- Google Analytics 4 is optional and requires a valid Measurement ID; no paid analytics or third-party tag manager is configured.
- Structured data intentionally avoids fabricated offers, prices, or ratings, so rich product results requiring those fields are not targeted.
- No social posting, email newsletter, or external CRM integration.
- No automated sitemap submission to search engines.

## 8. Testing and Tooling

- Automated tests cover unit, service integration, and key E2E journeys, but there is no full-fidelity visual regression suite, cross-browser matrix, load/performance benchmark, or 100% line/branch coverage gate.
- E2E tests require MongoDB plus seeded admin credentials/sample content; tests skip admin credentials if env seeds are missing.
- Playwright is configured for Chromium only.
- `next lint` is deprecated in favor of ESLint CLI in future Next.js releases; current lint passes with a notice.
- Build emits non-blocking `jose` Edge Runtime `CompressionStream`/`DecompressionStream` warnings from Auth.js dependencies.
- Do not run `next dev` concurrently with `next build`/`next start`/Playwright; `.next` writes conflict and can cause stale builds or invariant errors.
- The workspace is stored under OneDrive; synchronization of `node_modules`/`.next` can slow builds/tests. Prefer a local non-synced directory or exclusions.

## 9. Process Limitation

- The requested three independent specialized agents (Senior UI/UX Designer, Senior Full-Stack Developer, Lead Software Engineer) were not instantiated. The implementation and review were completed sequentially in one AI session. `docs/AGENT_PROGRESS.md` records this transparently.

## 10. Future Enhancements (Not Required for Current Scope)

- Production deployment with free-tier hosting/database and environment hardening.
- Amazon Associates onboarding and safe affiliate link maintenance workflows.
- Email/password reset and optional MFA.
- CDN/object storage migration for media at scale.
- Full visual regression and cross-browser E2E coverage.
- Scheduled publishing, richer editorial blocks, and real-time collaboration.

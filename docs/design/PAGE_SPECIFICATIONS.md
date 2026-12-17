# Page Specifications

## Public Pages

| Route | Purpose | Key Content | Visibility / States | SEO and Metadata |
| --- | --- | --- | --- | --- |
| `/` | Brand discovery homepage | Dynamic configured sections: hero/featured/latest/trending/categories/collections/products/buying guides/trust | Only published content in active categories; sections enabled/ordered from settings; hidden affiliate CTAs when disabled | Metadata defaults, Organization/WebSite JSON-LD, canonical |
| `/products` | Browse/filter products | Product cards, search/filter/sort controls, pagination | Published products in active categories only; empty state when no matches | Indexable listing metadata; filters reflected in URL/query |
| `/products/[slug]` | Product recommendation detail | Gallery/main image, description, recommendation reason, features, benefits, pros/cons, use cases, audience, considerations, source/basis, last reviewed date when recorded, optional book details, related content, trust/publication dates | 404 for draft/archived/inactive-category products or unverified media; affiliate CTA conditional on truthful programme status+global+product flags; review/verified flags required by service | Product metadata, canonical, Product JSON-LD without fabricated offers/ratings, breadcrumbs |
| `/categories` | Category directory | Active categories/cards | Inactive categories hidden | Collection/listing metadata |
| `/categories/[slug]` | Category detail | Category description, subcategories, eligible products, pagination | 404 for inactive category; only published visible products | Category metadata and breadcrumbs |
| `/collections` | Collection directory | Published collection cards | Published collections only | Listing metadata |
| `/collections/[slug]` | Curated collection detail | Collection description, ordered visible products | Published collection only; only published products in active categories, preserving configured order | Collection metadata and breadcrumbs |
| `/blog` | Buying guides listing | Published article cards, pagination | Published articles only | Blog/listing metadata |
| `/blog/[slug]` | Buying guide/article detail | Sanitized rich-text content, table of contents/headings, related products/collections, publication/update dates | Published articles only; links sanitized; unsafe HTML stripped | Article metadata, canonical, Article JSON-LD, breadcrumbs |
| `/search` | Cross-entity search | Query input, grouped results for products/categories/collections/articles, pagination | Published/active entities only; safely escapes hostile regex/query characters; empty state for no matches | No-index or search-appropriate metadata; canonical handling |
| `/about` | Brand/trust page | Configured legal/about HTML content | Always available; configured content rendered safely | Metadata |
| `/contact` | Contact page | Configured contact HTML content and contact email | Always available | Metadata |
| `/privacy-policy` | Privacy policy | Configured policy HTML | Always available | Metadata |
| `/terms-and-conditions` | Terms | Configured terms HTML | Always available | Metadata |
| `/affiliate-disclosure` | Affiliate disclosure | Configured disclosure HTML and explanation, tailored to truthful pre/post-enrollment programme status | Always available, including while affiliate links are disabled; no present-tense Associate claims before enrollment | Metadata |
| `/methodology` | Editorial methodology and trust page | Configured research/editorial methodology, affiliate programme status explanation, and legal review date only when recorded | Always available; explicitly labels unreviewed legal templates without inventing reviewer/date | Metadata |
| `/sitemap.xml` | Search engine sitemap | Static public routes + active categories, published products, collections, articles | Dynamic; excludes unpublished/inactive content | XML sitemap |
| `/robots.txt` | Crawl rules | Allow public, disallow `/admin`, `/api/admin`, `/api/auth`; sitemap reference | Dynamic | Robots |
| `/_not-found` and fallback | Not found/error | Helpful 404 with discovery links | Unmatched routes; no sensitive data | No-index |

## Admin Pages

All `/admin/*` routes except `/admin/login` require a valid Super Admin session.

| Route | Purpose | Key UI / Actions | Notes |
| --- | --- | --- | --- |
| `/admin/login` | Super Admin authentication | Email/password form, password visibility toggle, loading state, inline safe error alert | Hydration marker on form for E2E; successful login does a full navigation to dashboard; already-authenticated users redirect to dashboard |
| `/admin/dashboard` | Operational overview | Counts for products/categories/collections/articles/affiliate coverage/media storage, quick actions, recent items/activity, Super Admin team summary | Server-rendered dynamic data |
| `/admin/products` | Manage products | Search/filter/sort, status badges, pagination, create/edit/navigate, bulk/row actions supported by module | Shared across both admins; optimistic concurrency on edit |
| `/admin/products/new` | Create product | Full product form: basics, category/subcategory, images via media picker, recommendation fields, lists, affiliate fields, flags, SEO, publish/draft | Validation and media picker |
| `/admin/products/[id]/edit` | Edit product | Same form pre-populated with version for optimistic concurrency | Stale version returns conflict |
| `/admin/categories` | Manage categories | Hierarchy, active/navigation/featured flags, ordering, edit/delete | Delete blocked when referenced/has children |
| `/admin/categories/new` | Create category | Category form | Validation |
| `/admin/categories/[id]/edit` | Edit category | Pre-populated category form | Conflict/validation feedback |
| `/admin/collections` | Manage collections | List/status/order, create/edit | Published/ordered products |
| `/admin/collections/new` | Create collection | Collection form with ordered product selection | Validation |
| `/admin/collections/[id]/edit` | Edit collection | Pre-populated form | Conflict handling |
| `/admin/articles` | Manage buying guides | List/filter/status, create/edit, publish/archive flows | Sanitized HTML |
| `/admin/articles/new` | Create buying guide | Article form with Tiptap editor, metadata, related entities | HTML sanitization server-side |
| `/admin/articles/[id]/edit` | Edit buying guide | Pre-populated article form | Version handling |
| `/admin/media` | Media library, rights verification, and storage monitor | Upload single/multi with source/creator/licence/commercial-use metadata, verify/reject/reset rights controls, status/asset/verification filters, search, preview, metadata edit (resets verification), delete with reference protection, storage estimate | WebP conversion; `AMAZON_PROVIDED_CONTENT` never uploaded/cached in MongoDB; rights-aware public delivery; unreferenced-only delete |
| `/admin/media/register` | Media source/rights audit register | Searchable rights table with creator/source/licence/commercial-use/verification badges and per-asset usage references | Reference links are deduplicated across published/draft content; useful for manual rights audit |
| `/admin/readiness` | Amazon Associates readiness dashboard | Status (`NOT_READY`/`PREPARED_FOR_MANUAL_APPLICATION`), genuine target progress, 11 readiness checks, blockers, media/affiliate summaries, non-prediction disclaimer | Database-backed counts exclude `sample-*`; missing genuine inventory/owner legal review remains explicit; internal checklist only |
| `/admin/dashboard` | Operational overview | Live counts, readiness summary card, quick actions, recent items/activity, Super Admin team summary | Server-rendered dynamic data |
| `/admin/homepage` | Homepage Manager | Reorder/enable predefined sections, headings/descriptions, CTAs, image picker, product/category/collection/article selection previews | Saves settings used by public homepage |
| `/admin/affiliate` | Affiliate readiness | Truthful programme status, coverage summary, product affiliate URL/active controls (blocked before `ENROLLED`), Amazon URL validation guidance, global settings link/controls | Disabled by default; pre-enrollment wording avoids present-tense Associate claims; no fabricated links |
| `/admin/analytics` | Analytics configuration and summary | GA4 setting/flag, first-party event counters summary | GA4 only runs when configured |
| `/admin/activity` | Activity History | Filterable/paginated audit records: actor, action, resource, description, date | Read-only |
| `/admin/settings` | Website Settings | Branding/site identity, social links, navigation order/footer links, SEO defaults, legal HTML copy, editorial methodology copy, optional legal review date, Amazon programme status, feature flags, media pickers | Runs/persists singleton settings; dynamic public updates; review date stays blank until a human records actual legal review |
| `/admin/account` | Account Settings | Profile display name, read-only email/role/last login, password change requiring current password | Password change invalidates sessions and signs out |

## Shared Shell Specifications

### Public Header/Footer

- Header must keep brand identity and primary navigation readable without overflow.
- Mobile menu exposes all primary links and search.
- Footer exposes legal/trust links and configured social links.
- Affiliate/network links only appear when enabled and valid.

### Admin Shell

- Sidebar includes all operational sections (including Amazon Readiness and media rights register access) and public-site link.
- Top bar shows breadcrumb, public-site link, admin identity link, and Sign out.
- Sign out uses `signOutClient()` which posts to `/api/admin/signout` and then loads `/admin/login`.
- Responsive drawer handles navigation on small screens and closes after navigation.
- No horizontal overflow on any admin section.

## Global Rules

- Every admin mutation must require Super Admin authorization and log activity where applicable.
- Server validation is authoritative; client validation is only a usability aid.
- No secrets, password hashes, or raw error details are rendered to users.
- Publication dates/update dates and disclosure context are shown honestly.

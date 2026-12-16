# UX Architecture

## 1. Audiences

| Audience | Goals | Primary surfaces |
| --- | --- | --- |
| Public visitor | Discover useful, aesthetic, affordable finds; compare honest pros/cons; read buying guides; search quickly | Homepage, products, categories, collections, blog, search, trust pages |
| Super Admin (two equal users) | Create and maintain shared content, media, homepage composition, affiliate readiness, site settings, and account security without code changes | `/admin/*` dashboard |
| Search/social visitor | Land on a relevant page, understand trust and disclosure, navigate to related content | Canonical public pages, sitemap, structured data, disclosure links |

There are no customer accounts, carts, checkout flows, or lower-privilege admin roles.

## 2. Visitor Journey

```text
Discovery (search / social / direct)
  -> Homepage or landing page
  -> Browse / filter / search
  -> Product detail or buying guide
  -> Related product, category, collection, or guide
  -> Optional Amazon affiliate CTA (only when enabled + valid + active)
  -> Trust/legal and affiliate disclosure pages
```

### Public Information Architecture

- **Homepage**: dynamic section composition configured in Homepage Manager (Hero or newsletter-style sections, Featured Categories, Featured Collections, Featured Products, Latest Products, Trending Products, Buying Guides, Trust Section).
- **Products**: searchable/filterable/sortable catalog with pagination; each card leads to a detailed recommendation page.
- **Categories**: active category directory and hierarchical navigation; category pages show subcategories and eligible products.
- **Collections**: curated product sets with ordered items; only published/visible products appear.
- **Blog / Buying Guides**: editorial articles with rich-text content, table of contents, related products/collections, and sanitized rendering.
- **Search**: cross-entity search with grouped results and safe handling of special characters.
- **Trust pages**: About, Contact, Privacy Policy, Terms and Conditions, Affiliate Disclosure.

## 3. Super Admin Journey

### Authentication

1. Unauthenticated access to `/admin/*` redirects to `/admin/login`.
2. Sign in with seeded credentials. Invalid credentials show a safe generic alert; repeated failures are rate-limited.
3. Successful sign-in performs a full navigation to `/admin/dashboard`, ensuring server middleware sees the session cookie.
4. Sign out calls `/api/admin/signout`, which clears the Auth.js session cookie outside the `/admin` middleware, then navigates to `/admin/login`.
5. Password change requires current password, validates strength, increments `sessionVersion`, and signs out active sessions.

### Shared Workspace Navigation

- Overview dashboard: live counts, recent products/guides/activity, quick actions, and Super Admin team summary.
- Content modules: Products, Categories, Collections, Buying Guides (Articles), Media Library.
- Experience modules: Homepage Manager, Affiliate Links, Analytics.
- Governance: Activity History, Website Settings, Account Settings.

### Content Lifecycle

1. Create draft or directly publish where supported.
2. Edit with validation and optimistic concurrency; stale edits receive a conflict and preserve the latest server state.
3. Publish/unpublish/archive/restore/duplicate as appropriate.
4. Public visibility updates immediately through dynamic rendering/revalidation; no rebuild or deployment is required.
5. Mutations write Activity History records.
6. Safe deletion is blocked when references would be broken; media deletion is blocked while referenced.

### Media Workflow

1. Open Media Library or a picker dialog from a content form.
2. Upload JPEG/PNG/WebP; server validates magic bytes, resizes/compresses, converts to WebP, and stores binary data + metadata in MongoDB.
3. Reuse existing media by search; edit alt text.
4. Delete only unreferenced media.
5. Monitor estimated storage usage from the dashboard and media/storage endpoints.

## 4. Navigation and Layout Model

### Public Shell

- Header: brand, main links (Products, Categories, Collections, Buying Guides, Search, trust/about/contact as appropriate), mobile menu.
- Footer: brand blurb, navigation, trust/legal links, social links, copyright.
- Page content uses readable max-width containers, breadcrumbs on detail pages, and consistent card grids.

### Admin Shell

- Desktop: collapsible left sidebar + sticky top bar + content area.
- Mobile: top bar menu button opens a drawer; sidebar links close the drawer on navigation.
- Breadcrumb reflects the current admin location and edit/new routes.
- Top bar includes public site links, admin identity/account link, and Sign out.

## 5. Interface States

| State | Public | Admin |
| --- | --- | --- |
| Loading | Route loading/skeleton where provided; server-rendered content is primary | Loading skeletons for client-fetched pages and tables |
| Empty | Clear empty-state message and discovery links | Empty-state guidance + primary create/upload action |
| Error | Friendly error/404 page with navigation back to discovery | Toast/inline error from API with safe message; conflict prompts refresh |
| Success | Immediate published content update | Toast confirmation; forms refresh version/data |
| Disabled | Affiliate/analytics features hidden when flags off | Clear disabled/read-only states where applicable |
| Unauthorized | Redirect to login for admin routes | Generic invalid-credentials message; rate-limit message when blocked |

## 6. Content Visibility and Trust Rules

- Drafts, archived items, inactive categories, and draft-only media are never public.
- Products in inactive categories are hidden from listings and return 404 on direct public access.
- Collections only show published products in active categories, in configured order.
- Product publishing does not require an affiliate URL; affiliate CTAs only render when globally enabled, active, and validated.
- Affiliate disclosure is always accessible; product pages render disclosure context even while affiliate links are disabled.
- No fake ratings, prices, or purchase claims are displayed.

## 7. Accessibility and Inclusion

- Keyboard-first navigation for forms, dialogs, sidebar, and mobile drawer.
- Visible focus rings and semantic headings/landmarks.
- Accessible labels for form fields and icon-only buttons.
- Alt text required/recommended in media workflows; meaningful article images include alt text.
- Reduced-motion support via `prefers-reduced-motion`.
- Responsive layout from 320px upward with no horizontal overflow.

## 8. Error Recovery Patterns

- Failed form save: keep user input, show toast/alert with actionable message, allow retry.
- Conflict (409): inform editor that content changed; reload latest version before retry.
- Session invalidated (password change/version mismatch): redirect to login; require fresh credentials.
- Upload failure: show size/type guidance, keep dialog open, allow retry.
- Network/server failure: safe generic message; avoid leaking stack traces or secrets.
- Sign-out request fails: client still navigates to login; route clearing cookies is idempotent.

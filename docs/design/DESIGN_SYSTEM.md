# Design System

## 1. Brand Direction

**Nook & Note** is an editorial curation brand for useful, aesthetic, and affordable everyday finds. The interface combines warm paper surfaces, deep forest green actions, terracotta accents, and a serif display face to feel trustworthy and considered rather than like a generic e-commerce storefront.

Design principles:

1. **Editorial clarity** — content and honest recommendations lead; no fabricated prices, ratings, or offers.
2. **Warm utility** — calm paper tones with clear green actions and readable interface chrome.
3. **Trust by transparency** — affiliate disclosures and publication/update dates are visible and honest.
4. **Shared workspace** — both Super Admins see the same dashboard, data, and controls; no role-specific hidden areas.
5. **Zero-cost, performance-aware** — system-friendly fonts via Next.js, minimal dependencies, optimized WebP media.

## 2. Design Tokens

Defined in `src/app/globals.css` as CSS custom properties and consumed by Tailwind/CSS classes.

### Color

| Token | Value | Use |
| --- | --- | --- |
| `--bg-canvas` | `#faf8f4` | Page background, warm paper |
| `--bg-surface` | `#f2eee6` | Secondary surfaces, table headers, muted cards |
| `--bg-elevated` | `#ffffff` | Cards, dialogs, headers, elevated surfaces |
| `--text-primary` | `#1f2421` | Primary text, headings |
| `--text-muted` | `#5a625c` | Supporting text, metadata, placeholders |
| `--accent-primary` | `#2d5a43` | Primary actions, links, active navigation |
| `--accent-primary-hover` | `#234734` | Primary hover state |
| `--accent-secondary` | `#b86b43` | Warm editorial accent, labels, highlights |
| `--border-hairline` | `#e3ddd2` | Subtle borders, dividers |
| `--border-strong` | `#c8bfb0` | Stronger borders and separators |
| `--ring-focus` | `#2d5a43` | Visible keyboard focus rings |

Semantic status colors are used for success/warning/error/destructive states (for example destructive action `#b43c32`). Affiliate/trust notices use warm surface and accent combinations.

### Typography

| Role | Family | Usage |
| --- | --- | --- |
| Display / headings | Fraunces via `--font-display` | `h1`–`h4`, brand/site name, editorial titles |
| Body / UI | Plus Jakarta Sans via `--font-sans` | Body copy, navigation, forms, admin tables |

- Base body line-height is `1.6`; editorial prose uses `1.78` with responsive heading sizes.
- `.editorial-prose` styles long-form buying guides, including headings, lists, blockquotes, links, images, and tables.
- Fonts load with `display: swap` to avoid blank text.

### Shape, Spacing, and Elevation

- Base radius variables: `--radius-card: 0.75rem`, `--radius-pill: 9999px`.
- Common radii: `rounded-lg` for buttons/inputs, `rounded-xl` for cards/media, `rounded-2xl` for feature panels.
- Admin and public containers use centered `max-w-7xl` layouts with responsive padding (`p-4`, `sm:p-6`, `lg:p-8`).
- Elevation is restrained: `shadow-sm`/`shadow-xs`, hairline borders, and translucent sticky headers (`bg-[var(--bg-elevated)]/95`).

## 3. Core Components

### Buttons

`Button` (`src/components/ui/button.tsx`) variants:

- `default`: forest green fill, white text, hover darkening.
- `secondary`: surface fill with border.
- `outline`: elevated background with hairline border.
- `ghost`: text/icon action with surface hover.
- `destructive`: muted red destructive action.

Sizes: `default` (h-10), `sm` (h-8), `lg` (h-11), `icon` (h-9 w-9). Supports `asChild` via Radix Slot.

### Forms

- Inputs, textareas, selects, labels, and switches use consistent hairline borders, card/elevated backgrounds, and visible focus states.
- Field-level help/error text is placed near the control; server validation errors are surfaced via toast or inline alert.
- All inputs have associated labels. Admin login uses a show/hide password button with accessible label.
- Admin forms use optimistic concurrency metadata (`version`) without exposing technical internals to editors.

### Cards and Content Blocks

- `Card`, `CardHeader`, `CardTitle`, `CardDescription`, `CardContent` compose surface panels.
- Public cards (`ProductCard`, `ArticleCard`, `CategoryCard`, `CollectionCard`) prioritize imagery, title, concise description, and honest metadata.
- Admin metric cards and tables use the same surface hierarchy for visual continuity.

### Dialogs and Confirmations

- `Dialog` is built on Radix Dialog with overlay, focus management, and accessible title/description.
- `ConfirmDialog` guards destructive actions. Media selection uses a dialog with library search, upload strip, and alt text.
- Mobile admin navigation uses a drawer with overlay, close button, and body scroll lock.

### Feedback and Status

- Sonner toasts (`top-right`, rich colors, close button) for mutation success/failure.
- `StatusBadge` displays draft/published/archived states consistently.
- `EmptyState` provides a clear next action.
- Loading skeletons are used for page/table loading states.
- `analytics` and affiliate functionality display only when enabled; affiliate CTAs render conditionally.

## 4. Layout and Navigation

### Public Website

- Sticky/consistent header (`SiteHeader`) with site identity, primary navigation, category navigation, and search access.
- Footer (`SiteFooter`) with site identity, footer links, social links, and legal/trust links.
- Responsive mobile navigation and search; no horizontal overflow at 320px.
- Breadcrumbs and JSON-LD help orientation and SEO.

### Admin Shell

- Fixed desktop sidebar on `lg+`, collapsible between full labels and icon rail.
- Mobile drawer navigation under `lg`.
- Sticky top bar with breadcrumb, public-site links, signed-in admin identity, and Sign out.
- Consistent `main` content max-width and spacing.
- Navigation sections: Overview, Products, Categories, Collections, Buying Guides, Media Library, Homepage Manager, Affiliate Links, Analytics, Activity History, Website Settings, Account Settings.

## 5. Accessibility and Motion

- Semantic landmarks (`header`, `nav`, `main`, `aside`, `footer`) and heading hierarchy.
- Keyboard-visible focus rings using `--ring-focus` with 2px outline and offset.
- Icon-only buttons carry `aria-label`; decorative icons use `aria-hidden="true"`.
- Forms have labels, required indicators, and inline feedback.
- `prefers-reduced-motion` reduces animations/transitions to near-zero.
- Color contrast is checked for body text, green actions, and destructive actions.
- Dialogs use Radix focus trapping; overlays close predictably.

## 6. Responsive Behavior

Verified breakpoints follow Tailwind defaults:

- **320px+**: single-column content, mobile drawer navigation, stacked cards, no horizontal overflow.
- **sm (640px+)**: two-column grids, visible breadcrumb labels, compact sign-out label.
- **md (768px+)**: richer card grids and form columns.
- **lg (1024px+)**: persistent admin sidebar and multi-column desktop layouts.

## 7. Visual QA Checklist

- Header/footer align and do not overlap content on mobile.
- No horizontal scroll on `/`, `/products`, `/products/[slug]`, `/search`, `/blog`, `/blog/[slug]`, trust pages, and admin sections at 320px and desktop widths.
- Primary action color is consistent; destructive actions are visually distinct.
- Focus states are visible on every interactive control.
- Loading, empty, error, and success states are present on data-driven screens.
- Affiliate disclosure/CTA never appear as active links when affiliate is disabled.
- Admin sign-out clears the session and returns to `/admin/login`.
- Images have alt text where meaningful; decorative icons are hidden from assistive tech.

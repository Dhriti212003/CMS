# Component Library

All components live under `src/components`. Styling uses Tailwind CSS v4 utilities and the CSS variables documented in `DESIGN_SYSTEM.md`. Use existing primitives before adding new patterns.

## UI Primitives (`src/components/ui`)

| Component | File | Responsibility |
| --- | --- | --- |
| `Button` | `button.tsx` | Variant/size-aware button with `asChild`, disabled, focus, and hover states |
| `Card`, `CardHeader`, `CardTitle`, `CardDescription`, `CardContent` | `card.tsx` | Elevated surface primitives used across admin and public pages |
| `Dialog*` | `dialog.tsx` | Radix-based modal with overlay, focus management, header/content composition |
| `Input` | `input.tsx` | Styled text/email/password/url/number input with focus and disabled states |
| `Label` | `label.tsx` | Radix label tied to form controls |
| `Select` | `select.tsx` | Radix select primitive for consistent option controls |
| `Switch` | `switch.tsx` | Radix switch for boolean settings/flags |
| `Textarea` | `textarea.tsx` | Multi-line form input with consistent styling |
| `Badge` | `badge.tsx` | Compact status/label primitive |
| `Skeleton` | `skeleton.tsx` | Pulse placeholder for loading layouts |

## Shared Components (`src/components/shared`)

| Component | Responsibility |
| --- | --- |
| `ConfirmDialog` | Confirmation guard for destructive actions |
| `EmptyState` | Consistent empty-data message with optional action |
| `PaginationControls` | Server-safe pagination links built from href functions; no client hook required |
| `StatusBadge` | Consistent draft/published/archived/active status display |
| `GaScript` | Conditionally renders Google Analytics script only when configured |

## Public Components (`src/components/public`)

| Component | Responsibility |
| --- | --- |
| `SiteHeader` | Brand identity, primary/category navigation, mobile menu, search access |
| `SiteFooter` | Brand summary, configured footer links, legal/trust links, social links |
| `Breadcrumbs` | Accessible breadcrumb trail for detail pages |
| `ProductCard` | Product card with image, title, summary, category/metadata, link to detail |
| `CategoryCard` | Category card with image/description and link |
| `CollectionCard` | Collection card with cover, description, and link |
| `ArticleCard` | Buying guide card with image, title, excerpt, dates/metadata |
| `SectionHeading` | Consistent editorial section heading/description layout |
| `ImageGallery` | Product/gallery image viewer with thumbnails and accessible alt text |
| `AffiliateCta` | Renders Amazon outbound CTA only when affiliate is enabled, active, and URL is valid |
| `AnalyticsTracker` | Client-side first-party/GA4 event tracking hook when analytics is enabled |
| `LegalContentPage` | Shared layout for configured legal/trust HTML pages |
| `ShareLinkButton` | Copy/share link control with accessible feedback |

## Admin Components (`src/components/admin`)

| Component | Responsibility |
| --- | --- |
| `AdminShell` | Responsive admin layout, sidebar/drawer navigation, breadcrumb, identity, sign-out |
| `ProductForm` | Create/edit product with all fields, validation, media picker, affiliate/SEO flags |
| `CategoryForm` | Create/edit category with hierarchy, ordering, active/nav/featured flags |
| `CollectionForm` | Create/edit collection with ordered product selection |
| `ArticleForm` | Create/edit article with Tiptap rich text, metadata, related entities |
| `TiptapEditor` | Rich-text editor for buying guides with toolbar/content synchronization |
| `MediaPickerDialog` | Search/upload/select media dialog with alt text and previews |
| `TagListInput` | Reusable tag/list entry control used by content forms |

## Component Conventions

- **Server vs client boundaries**: mark only interactive components with `"use client"`. Do not pass functions from Server Components to Client Components unless using a server action or serializable props. `PaginationControls` deliberately remains a Server Component.
- **Styling**: use existing CSS variables and Tailwind classes; avoid hard-coded colors except documented semantic status colors.
- **Accessibility**: include `type="button"` on non-submit buttons, labels for inputs, `aria-label` for icon-only controls, `aria-hidden="true"` for decorative icons, and focus-visible rings.
- **Forms**: disable submit while saving, show loading text, surface server errors via toast or alert, preserve user input on failure.
- **Data fetching**: public pages prefer Server Components and service functions; admin client pages fetch `/api/admin/*` and display loading/empty states.
- **Dialogs**: controlled via `open`/`onOpenChange`; close on selection after invoking callback.
- **Toasts**: Sonner is mounted in the root layout; use success/error messages that are user-safe and specific.
- **Images**: use `/api/media/[id]` URLs or Next/Image with `unoptimized` where appropriate; meaningful images require alt text.
- **Adding components**: check for an existing primitive first, colocate module-specific forms under `admin`, keep shared UI generic, and add tests/E2E coverage when behavior is critical.

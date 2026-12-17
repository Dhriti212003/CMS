# Database Design

## 1. Collections Overview
1. **users**: Super Admin accounts (`SUPER_ADMIN` role only).
2. **products**: Curated products with recommendation content, media refs, optional affiliate object, SEO metadata, status (`DRAFT | PUBLISHED | ARCHIVED`), optimistic locking `version`, `productType` (`GENERAL | BOOK`), `bookDetails` (author, genre, edition, ISBN, reading preferences), `sourceInformation`, and `lastReviewedAt`.
3. **categories**: Hierarchical categories (`parentCategoryId`), visibility flags (`isActive`, `showInNavigation`, `featured`), `displayOrder`, and SEO.
4. **collections**: Ordered product references (`productIds`), `coverImageId`, publication status, and `version`.
5. **articles**: Buying guides storing validated Tiptap HTML/JSON safely, `featuredImageId`, `authorId`, `categoryId`, `relatedProductIds`, `relatedCollectionIds`, status, and `version`.
6. **media**: Server-processed WebP binary buffers (`data: Buffer`, `select: false` by default), dimensions, byte sizes, alt text, rights metadata (`title`, `source`, `sourceUrl`, `creator`, `licenseType`, `licenseUrl`, `licenseInformation`, `attributionRequirements`, `commercialUse`, `assetType`), verification state (`verificationStatus`, `verificationNotes`, `verifiedBy`, `verifiedAt`), and `uploadedBy`. Verification is indexed for filtering and required for public delivery.
7. **sitesettings**: Singleton document (`key: "default"`) storing general brand info, social links, `homepageSections`, `navigationSettings`, `seoDefaults`, `legalContent` (including `methodology`), `legalReviewedAt`, `affiliateSettings` (including `amazonProgramStatus`), `analyticsSettings`, `featureFlags`, and `version`.
8. **activitylogs**: Immutable audit trail (`userId`, `actorName`, `action`, `resourceType`, `resourceId`, `description`, `timestamp`) with configurable TTL or bounded retention.
9. **ratelimitrecords**: Persistent sliding/fixed window counters (`key`, `attempts`, `expiresAt` with TTL index).
10. **analyticsdaily**: Bounded daily aggregated counters (`date`, `resourceType`, `resourceId`, `views`, `affiliateClicks`) avoiding per-visitor event bloat.

## 2. Relationships
- `User` 1 -> N `Product` (`createdBy`, `updatedBy`)
- `User` 1 -> N `Article` (`authorId`, `createdBy`, `updatedBy`)
- `User` 1 -> N `Media` (`uploadedBy`)
- `User` 1 -> N `ActivityLog` (`userId`)
- `Category` 1 -> N `Category` (`parentCategoryId`)
- `Category` 1 -> N `Product` (`categoryId`, `subcategoryId`)
- `Collection` M <-> N `Product` (`productIds[]`)
- `Article` M <-> N `Product` (`relatedProductIds[]`)
- `Article` M <-> N `Collection` (`relatedCollectionIds[]`)
- `Media` 1 -> N Content Entities (referenced by ObjectId; never embedded as Base64)
- Readiness is a derived database view (no separate collection): computed from products, categories, collections, articles, media, and settings, with `sample-*` records excluded from genuine counts.

## 3. Key Indexes & Supported Query Patterns
| Collection | Index | Query Pattern |
|---|---|---|
| `users` | `{ email: 1 }` (unique) | Admin login lookup |
| `products` | `{ slug: 1 }` (unique) | Public detail & slug uniqueness check |
| `products` | `{ status: 1, publishedAt: -1 }` | Public latest products & admin status filter |
| `products` | `{ status: 1, categoryId: 1, displayOrder: 1 }` | Category product listing |
| `products` | `{ status: 1, featured: 1, trending: 1 }` | Homepage curated sections |
| `products` | Text index on `name`, `shortDescription`, `tags` | Search queries |
| `categories` | `{ slug: 1 }` (unique), `{ isActive: 1, displayOrder: 1 }` | Navigation & active category queries |
| `collections` | `{ slug: 1 }` (unique), `{ status: 1, displayOrder: 1 }` | Public collections & homepage |
| `articles` | `{ slug: 1 }` (unique), `{ status: 1, publishedAt: -1 }` | Blog listing & detail |
| `activitylogs` | `{ timestamp: -1 }`, `{ userId: 1, timestamp: -1 }` | Admin activity filters & pagination |
| `ratelimitrecords` | `{ key: 1 }` (unique), `{ expiresAt: 1 }` (TTL) | Login & mutation rate limiting |
| `analyticsdaily` | `{ date: 1, resourceType: 1, resourceId: 1 }` (unique) | Daily bounded view/click aggregation |

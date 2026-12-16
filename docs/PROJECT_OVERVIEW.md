# Project Overview

## 1. Mission & Positioning
This platform is a full-stack **Affiliate Product Discovery & Recommendation Platform** designed for **useful, aesthetic, and affordable everyday finds**. Initially targeted at an Indian audience (college students, working professionals, young adults, home organization enthusiasts, budget-conscious shoppers, and Pinterest users), the architecture remains clean and flexible for future expansion without introducing multi-country affiliate integrations or currency conversions in v1.

Rather than functioning as a traditional e-commerce storefront (no carts, no checkout, no customer accounts), the website acts as a trusted editorial and curation layer between organic discovery channels (Pinterest, Google Search, social media) and Amazon.

## 2. Business Model & Visitor Journey
```
Pinterest / Google Search / Social Media / Direct Visit
  ↓
Public Discovery Website (Curated Products, Collections, Buying Guides)
  ↓
Amazon Affiliate Link (Conditional on Global Flag & Link Validity)
  ↓
Amazon Website (Cart, Checkout, Payment, Fulfillment, Returns)
```

## 3. Core Capabilities
- **Public Discovery Experience**: Server-rendered homepage, product listings, product detail pages with honest pros/cons and use cases, dynamic categories/subcategories, curated collections, rich buying guides/articles, and full-text/regex-safe search.
- **Shared Super Admin Dashboard**: Single unified CMS operated by **two equal Super Admins** (`SUPER_ADMIN`) managing the same MongoDB database independently without touching source code.
- **Zero-Cost Local Stack**: Built strictly with free, open-source technologies (Next.js App Router, TypeScript, Tailwind CSS, shadcn/ui, MongoDB + Mongoose, Auth.js, Sharp, Tiptap, Vitest, Playwright).
- **MongoDB Binary Media Storage**: Server-processed WebP images stored cleanly in a dedicated `Media` collection via an abstracted `MediaStorage` interface (`MongoDBMediaStorage`), avoiding external paid object storage while preserving future migration flexibility.
- **Affiliate Readiness**: Works end-to-end with `affiliateEnabled = false` by default. Products can be created, edited, and published without affiliate URLs. When Amazon Associates approval is obtained later, links can be enabled globally and per product without code changes.

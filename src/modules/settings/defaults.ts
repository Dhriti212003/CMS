import type { HomepageSectionType } from "@/config/constants";

export interface DefaultHomepageSection {
  id: string;
  type: HomepageSectionType;
  heading: string;
  description: string;
  enabled: boolean;
  displayOrder: number;
  imageId: null;
  ctaText: string;
  ctaHref: string;
  secondaryCtaText: string;
  secondaryCtaHref: string;
  selectedProductIds: [];
  selectedCategoryIds: [];
  selectedCollectionIds: [];
  selectedArticleIds: [];
}

export function getDefaultHomepageSections(): DefaultHomepageSection[] {
  return [
    {
      id: "hero",
      type: "HERO",
      heading: "Discover little things that make everyday life better.",
      description:
        "Thoughtfully curated, aesthetic, and affordable finds for your desk, study routine, home organization, and everyday lifestyle.",
      enabled: true,
      displayOrder: 0,
      imageId: null,
      ctaText: "Explore curated finds",
      ctaHref: "/products",
      secondaryCtaText: "Read buying guides",
      secondaryCtaHref: "/blog",
      selectedProductIds: [],
      selectedCategoryIds: [],
      selectedCollectionIds: [],
      selectedArticleIds: [],
    },
    {
      id: "featured-categories",
      type: "FEATURED_CATEGORIES",
      heading: "Browse by space & routine",
      description:
        "Explore categories organized around how you work, study, cook, and unwind.",
      enabled: true,
      displayOrder: 1,
      imageId: null,
      ctaText: "All categories",
      ctaHref: "/categories",
      secondaryCtaText: "",
      secondaryCtaHref: "",
      selectedProductIds: [],
      selectedCategoryIds: [],
      selectedCollectionIds: [],
      selectedArticleIds: [],
    },
    {
      id: "featured-collections",
      type: "FEATURED_COLLECTIONS",
      heading: "Curated collections",
      description:
        "Cohesive sets of practical items paired together for desks, hostels, kitchens, and small spaces.",
      enabled: true,
      displayOrder: 2,
      imageId: null,
      ctaText: "View all collections",
      ctaHref: "/collections",
      secondaryCtaText: "",
      secondaryCtaHref: "",
      selectedProductIds: [],
      selectedCategoryIds: [],
      selectedCollectionIds: [],
      selectedArticleIds: [],
    },
    {
      id: "featured-products",
      type: "FEATURED_PRODUCTS",
      heading: "Editor’s featured picks",
      description:
        "Standout everyday tools chosen for durability, clean design, and practical value.",
      enabled: true,
      displayOrder: 3,
      imageId: null,
      ctaText: "Browse all finds",
      ctaHref: "/products?sort=featured",
      secondaryCtaText: "",
      secondaryCtaHref: "",
      selectedProductIds: [],
      selectedCategoryIds: [],
      selectedCollectionIds: [],
      selectedArticleIds: [],
    },
    {
      id: "latest-products",
      type: "LATEST_PRODUCTS",
      heading: "Latest additions",
      description:
        "Newly researched and published finds added by our editorial team.",
      enabled: true,
      displayOrder: 4,
      imageId: null,
      ctaText: "See newest finds",
      ctaHref: "/products?sort=newest",
      secondaryCtaText: "",
      secondaryCtaHref: "",
      selectedProductIds: [],
      selectedCategoryIds: [],
      selectedCollectionIds: [],
      selectedArticleIds: [],
    },
    {
      id: "trending-products",
      type: "TRENDING_PRODUCTS",
      heading: "Currently notable finds",
      description:
        "Manually highlighted picks our editors are revisiting for everyday utility.",
      enabled: true,
      displayOrder: 5,
      imageId: null,
      ctaText: "Explore all finds",
      ctaHref: "/products",
      secondaryCtaText: "",
      secondaryCtaHref: "",
      selectedProductIds: [],
      selectedCategoryIds: [],
      selectedCollectionIds: [],
      selectedArticleIds: [],
    },
    {
      id: "buying-guides",
      type: "BUYING_GUIDES",
      heading: "Buying guides & notes",
      description:
        "Honest comparisons, checklists, and practical advice to help you buy once and buy well.",
      enabled: true,
      displayOrder: 6,
      imageId: null,
      ctaText: "Read all guides",
      ctaHref: "/blog",
      secondaryCtaText: "",
      secondaryCtaHref: "",
      selectedProductIds: [],
      selectedCategoryIds: [],
      selectedCollectionIds: [],
      selectedArticleIds: [],
    },
    {
      id: "trust-section",
      type: "TRUST_SECTION",
      heading: "How we research & curate",
      description:
        "Every item listed on this platform is researched for real-world practicality, honest limitations, and everyday affordability. We never fabricate star ratings, discounts, or personal test claims—and affiliate links are always clearly disclosed.",
      enabled: true,
      displayOrder: 7,
      imageId: null,
      ctaText: "About our curation process",
      ctaHref: "/about",
      secondaryCtaText: "Affiliate disclosure",
      secondaryCtaHref: "/affiliate-disclosure",
      selectedProductIds: [],
      selectedCategoryIds: [],
      selectedCollectionIds: [],
      selectedArticleIds: [],
    },
  ];
}

export function getDefaultLegalContent() {
  return {
    about: `<h2>About Our Curation Platform</h2>
<p>We built this platform to help college students, young professionals, and home organizers discover genuinely useful, aesthetic, and affordable everyday essentials without wading through endless clutter.</p>
<h3>How We Select Products</h3>
<p>Our two-person editorial team researches product specifications, everyday usability, material quality, and common buyer considerations before writing each recommendation. We clearly list both strengths and limitations so you can decide what fits your space and budget.</p>
<h3>Editorial Independence</h3>
<p>Whether or not an affiliate link is present on a page, our recommendation criteria stay the same. Please review and customize this copy from Website Settings before public launch.</p>`,

    contact: `<h2>Get in Touch</h2>
<p>Have a question about a guide, spotted outdated product details, or want to suggest an everyday essential category? Reach out to our editorial team by email.</p>
<p>Please customize this contact page from the Super Admin Website Settings before launching publicly.</p>`,

    privacyPolicy: `<h2>Privacy Policy</h2>
<p><em>Notice: Website owners must review and tailor this policy to match their exact jurisdiction and analytics setup before public launch.</em></p>
<h3>Information We Collect</h3>
<p>Public visitors can browse products, collections, and buying guides without registering or creating an account. If analytics are enabled by the site administrators, aggregated usage events (such as page views and outbound link clicks) may be recorded without collecting sensitive personal credentials.</p>
<h3>Cookies</h3>
<p>Essential security cookies are used solely for authenticated administrators. Optional analytics cookies are only loaded if an analytics Measurement ID is configured.</p>
<h3>External Links</h3>
<p>When you follow an external link to Amazon or another website, that site’s own privacy policy governs your visit.</p>`,

    termsAndConditions: `<h2>Terms and Conditions</h2>
<p><em>Notice: Website owners must review and finalize these terms before public launch.</em></p>
<h3>Informational Purpose</h3>
<p>All product recommendations, comparisons, and buying guides on this website are provided for general informational and discovery purposes. Product availability, pricing, and specifications on external retailer websites may change at any time.</p>
<h3>Third-Party Retailers</h3>
<p>We do not sell products directly, process payments, or manage shipping and returns. Any purchase you make is governed by the terms of the third-party retailer (such as Amazon).</p>`,

    affiliateDisclosure: `<h2>Affiliate Disclosure</h2>
<p><strong>Current status: not enrolled in the Amazon Associates programme.</strong></p>
<p>This website is preparing an Amazon Associates application. Affiliate links are disabled by default, and we do not currently earn commissions from qualifying purchases.</p>
<p>If our application is accepted and approved, some outbound links to Amazon may become affiliate links. In that case, we may earn a commission if you click a link and make a qualifying purchase, at no additional cost to you. We will update this disclosure before activating any affiliate link.</p>
<p>We do not fabricate star ratings, review counts, prices, or discounts, and we include products even when no affiliate link is active.</p>`,

    methodology: `<h2>Editorial Methodology</h2>
<p>Our goal is to publish a small number of genuinely useful, clearly explained recommendations instead of an endless catalogue of thin listings.</p>
<h3>How We Research</h3>
<p>Each entry is based on stated research sources such as official specifications, manufacturer documentation, and published owner feedback. We record the research basis on the product page and its last reviewed date. We do not claim hands-on testing or personal purchases unless that actually happened and the site owner can verify it.</p>
<h3>What We Look For</h3>
<ul>
<li>Useful everyday function for a clear reader and use case.</li>
<li>Honest trade-offs, limitations, and things to check before buying.</li>
<li>Material and build information that can be reasonably supported.</li>
<li>Images with documented commercial-use rights.</li>
</ul>
<h3>What We Refuse To Fabricate</h3>
<p>We do not invent prices, discounts, star ratings, review counts, ownership claims, testing claims, or the likelihood of Amazon approval. Product details and prices on retailer sites can change; always verify current information on the retailer page before purchasing.</p>
<h3>Corrections</h3>
<p>If you spot an error or outdated detail, contact us so an editor can review and update the entry.</p>`,
  };
}

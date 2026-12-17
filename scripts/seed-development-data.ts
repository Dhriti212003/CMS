import "dotenv/config";
import sharp from "sharp";
import { connectDB, disconnectDB } from "../src/lib/db";
import { logActivity } from "../src/modules/activity/service";
import { UserModel } from "../src/modules/users/model";
import { MediaModel } from "../src/modules/media/model";
import { ProductModel } from "../src/modules/products/model";
import { CategoryModel } from "../src/modules/categories/model";
import { CollectionModel } from "../src/modules/collections/model";
import { ArticleModel } from "../src/modules/articles/model";
import {
  processAndUploadMedia,
  verifyMediaRights,
} from "../src/modules/media/service";
import { createCategory } from "../src/modules/categories/service";
import { createProduct } from "../src/modules/products/service";
import { createCollection } from "../src/modules/collections/service";
import { createArticle } from "../src/modules/articles/service";
import type { AuthenticatedAdmin } from "../src/lib/authorization";

const SAMPLE_PREFIX = "sample-";
const SAMPLE_SOURCE = "Sample generated artwork (original, local development only)";

function buildArtworkSvg(opts: {
  width: number;
  height: number;
  bg: string;
  accent: string;
  secondary: string;
  variant: number;
}): string {
  const { width: w, height: h, bg, accent, secondary, variant } = opts;
  const grid = 60;
  const shapes: string[] = [];

  // Subtle paper grid
  for (let x = grid; x < w; x += grid) {
    shapes.push(
      `<line x1="${x}" y1="0" x2="${x}" y2="${h}" stroke="${accent}" stroke-opacity="0.08" stroke-width="1"/>`
    );
  }
  for (let y = grid; y < h; y += grid) {
    shapes.push(
      `<line x1="0" y1="${y}" x2="${w}" y2="${y}" stroke="${accent}" stroke-opacity="0.08" stroke-width="1"/>`
    );
  }

  const cx = w / 2;
  const cy = h / 2;
  const r = Math.min(w, h) * 0.28;

  if (variant % 4 === 0) {
    shapes.push(
      `<rect x="${cx - r}" y="${cy - r * 0.8}" width="${r * 2}" height="${r * 1.6}" rx="${r * 0.18}" fill="${accent}" fill-opacity="0.9"/>`,
      `<rect x="${cx - r * 0.55}" y="${cy - r * 0.45}" width="${r * 1.1}" height="${r * 0.42}" rx="${r * 0.08}" fill="${bg}"/>`,
      `<circle cx="${cx}" cy="${cy + r * 0.45}" r="${r * 0.16}" fill="${secondary}"/>`
    );
  } else if (variant % 4 === 1) {
    shapes.push(
      `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${accent}" fill-opacity="0.92"/>`,
      `<circle cx="${cx}" cy="${cy}" r="${r * 0.55}" fill="${bg}" fill-opacity="0.85"/>`,
      `<rect x="${cx - r * 0.16}" y="${cy - r * 0.16}" width="${r * 0.32}" height="${r * 0.32}" rx="8" fill="${secondary}"/>`
    );
  } else if (variant % 4 === 2) {
    shapes.push(
      `<rect x="${cx - r * 0.9}" y="${cy - r * 1.15}" width="${r * 1.8}" height="${r * 2.3}" rx="${r * 0.14}" fill="${accent}" fill-opacity="0.9"/>`,
      `<circle cx="${cx}" cy="${cy - r * 0.45}" r="${r * 0.34}" fill="${bg}"/>`,
      `<rect x="${cx - r * 0.55}" y="${cy + r * 0.15}" width="${r * 1.1}" height="${r * 0.14}" rx="7" fill="${bg}" fill-opacity="0.85"/>`,
      `<rect x="${cx - r * 0.35}" y="${cy + r * 0.45}" width="${r * 0.7}" height="${r * 0.14}" rx="7" fill="${secondary}"/>`
    );
  } else {
    shapes.push(
      `<polygon points="${cx},${cy - r} ${cx + r},${cy + r * 0.75} ${cx - r},${cy + r * 0.75}" fill="${accent}" fill-opacity="0.9"/>`,
      `<circle cx="${cx}" cy="${cy + r * 0.2}" r="${r * 0.22}" fill="${bg}"/>`
    );
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">
    <rect width="${w}" height="${h}" fill="${bg}"/>
    ${shapes.join("\n")}
  </svg>`;
}

async function generateSamplePng(opts: {
  width: number;
  height: number;
  bg: string;
  accent: string;
  secondary: string;
  variant: number;
}): Promise<Buffer> {
  const svg = buildArtworkSvg(opts);
  return sharp(Buffer.from(svg)).png().toBuffer();
}

const PALETTE = [
  { bg: "#f2eee6", accent: "#2d5a43", secondary: "#b86b43" },
  { bg: "#f6efe9", accent: "#3c4f6b", secondary: "#c97b5a" },
  { bg: "#eef1ea", accent: "#4b6043", secondary: "#d09a5b" },
  { bg: "#f4eeee", accent: "#7a4b4b", secondary: "#3e5e58" },
  { bg: "#eef0f2", accent: "#44566c", secondary: "#c28b4f" },
  { bg: "#f5f1e6", accent: "#6b5a34", secondary: "#3d6655" },
];

async function cleanSampleData(): Promise<void> {
  const slugRegex = new RegExp(`^${SAMPLE_PREFIX}`);
  const [p, c, col, a] = await Promise.all([
    ProductModel.deleteMany({ slug: slugRegex }),
    CategoryModel.deleteMany({ slug: slugRegex }),
    CollectionModel.deleteMany({ slug: slugRegex }),
    ArticleModel.deleteMany({ slug: slugRegex }),
  ]);
  const m = await MediaModel.deleteMany({ source: SAMPLE_SOURCE });
  console.log(
    `Removed sample content: products=${p.deletedCount}, categories=${c.deletedCount}, collections=${col.deletedCount}, articles=${a.deletedCount}, media=${m.deletedCount}`
  );
}

async function run(): Promise<void> {
  await connectDB();

  if (process.argv.includes("--clean")) {
    await cleanSampleData();
    return;
  }

  const adminDoc = await UserModel.findOne({ role: "SUPER_ADMIN", status: "ACTIVE" }).lean();
  if (!adminDoc) {
    throw new Error(
      "No Super Admin account found. Run `npm run seed:admins` first."
    );
  }
  const actor: AuthenticatedAdmin = {
    id: adminDoc._id.toString(),
    name: adminDoc.name,
    email: adminDoc.email,
    role: "SUPER_ADMIN",
    sessionVersion: adminDoc.sessionVersion,
    lastLoginAt: adminDoc.lastLoginAt ?? null,
  };

  const existingSample = await ProductModel.exists({ slug: /^sample-/ });
  if (existingSample) {
    console.log("Sample content already present. Run `npm run seed:dev:clean` to remove it first.");
    return;
  }

  console.log("Generating and uploading original sample images...");
  async function makeImage(
    name: string,
    width: number,
    height: number,
    variant: number,
    alt: string
  ) {
    const p = PALETTE[variant % PALETTE.length];
    const png = await generateSamplePng({
      width,
      height,
      bg: p.bg,
      accent: p.accent,
      secondary: p.secondary,
      variant,
    });
    const uploaded = await processAndUploadMedia({
      buffer: png,
      originalFileName: `${name}.png`,
      mimeType: "image/png",
      title: `Sample original artwork: ${name}`,
      altText: alt,
      source: SAMPLE_SOURCE,
      creator: "Site editorial team (original generated sample artwork)",
      licenseType: "ORIGINAL_WORK",
      licenseInformation:
        "Original generated artwork created for Clearly labeled local development sample content.",
      attributionRequirements: "None required for this original sample artwork.",
      commercialUse: "ALLOWED",
      assetType: "ORIGINAL_GRAPHIC",
      variant: "product",
      actor,
    });
    return verifyMediaRights(
      uploaded._id,
      {
        status: "VERIFIED",
        verificationNotes:
          "Sample-only original generated graphic. Not real product photography and excluded from genuine readiness counts.",
      },
      actor
    );
  }

  console.log("Creating sample categories...");
  const catDeskImg = await makeImage("sample-cat-desk", 1200, 750, 0, "Sample desk essentials category artwork");
  const catStudyImg = await makeImage("sample-cat-study", 1200, 750, 1, "Sample study essentials category artwork");
  const catHomeImg = await makeImage("sample-cat-home", 1200, 750, 2, "Sample home organization category artwork");
  const catKitchenImg = await makeImage("sample-cat-kitchen", 1200, 750, 3, "Sample kitchen accessories category artwork");

  const catDesk = await createCategory(
    {
      name: "Sample Desk Essentials",
      slug: "sample-desk-essentials",
      description: "Sample category for local development: desk organizers and workspace upgrades.",
      imageId: catDeskImg._id,
      parentCategoryId: null,
      displayOrder: 1,
      isActive: true,
      showInNavigation: true,
      featured: true,
      seo: { title: "", description: "" },
    },
    actor
  );
  const catStudy = await createCategory(
    {
      name: "Sample Study Essentials",
      slug: "sample-study-essentials",
      description: "Sample category for local development: notebooks, lamps, and focused study tools.",
      imageId: catStudyImg._id,
      parentCategoryId: null,
      displayOrder: 2,
      isActive: true,
      showInNavigation: true,
      featured: true,
      seo: { title: "", description: "" },
    },
    actor
  );
  const catHome = await createCategory(
    {
      name: "Sample Home Organization",
      slug: "sample-home-organization",
      description: "Sample category for local development: storage baskets, shelves, and tidy-up helpers.",
      imageId: catHomeImg._id,
      parentCategoryId: null,
      displayOrder: 3,
      isActive: true,
      showInNavigation: true,
      featured: true,
      seo: { title: "", description: "" },
    },
    actor
  );
  const catKitchen = await createCategory(
    {
      name: "Sample Kitchen Accessories",
      slug: "sample-kitchen-accessories",
      description: "Sample category for local development: practical kitchen organizers and daily-use aids.",
      imageId: catKitchenImg._id,
      parentCategoryId: null,
      displayOrder: 4,
      isActive: true,
      showInNavigation: true,
      featured: true,
      seo: { title: "", description: "" },
    },
    actor
  );

  console.log("Creating sample products...");
  const productSpecs = [
    {
      name: "Sample Bamboo Desk Organizer",
      slug: "sample-bamboo-desk-organizer",
      brand: "Sample Brand A",
      categoryId: catDesk._id,
      shortDescription:
        "Sample content: a compact multi-slot organizer that keeps pens, cables, and notes in one reachable spot.",
      description:
        "Sample content for local development. This compact desk organizer offers a simple way to group everyday stationery and small accessories so the working surface stays clear. Consider the footprint of your desk before choosing a slot layout.",
      tags: ["sample-data", "desk", "organization"],
      featured: true,
      trending: true,
      variant: 0,
    },
    {
      name: "Sample Adjustable Reading Lamp",
      slug: "sample-adjustable-reading-lamp",
      brand: "Sample Brand B",
      categoryId: catStudy._id,
      shortDescription:
        "Sample content: a simple adjustable lamp with a focused beam for late-night reading or study sessions.",
      description:
        "Sample content for local development. An adjustable reading lamp lets you point light where it is needed without lighting the entire room. Check the base size and cable length to make sure it suits your table.",
      tags: ["sample-data", "study", "lighting"],
      featured: true,
      trending: false,
      variant: 1,
    },
    {
      name: "Sample Woven Storage Basket",
      slug: "sample-woven-storage-basket",
      brand: "Sample Brand C",
      categoryId: catHome._id,
      shortDescription:
        "Sample content: a soft-sided basket that corrals throws, cables, or laundry in small spaces.",
      description:
        "Sample content for local development. A woven storage basket makes open shelving and floor corners easier to tidy. Measure the space and decide whether you prefer a structured rim or a collapsible design.",
      tags: ["sample-data", "home", "storage"],
      featured: true,
      trending: false,
      variant: 2,
    },
    {
      name: "Sample Stackable Spice Jars",
      slug: "sample-stackable-spice-jars",
      brand: "Sample Brand D",
      categoryId: catKitchen._id,
      shortDescription:
        "Sample content: stackable clear jars that make a crowded spice shelf easier to scan and use.",
      description:
        "Sample content for local development. Stackable spice jars help keep similar containers aligned so labels stay visible. Confirm the lid seal and jar capacity suit how often you cook.",
      tags: ["sample-data", "kitchen", "storage"],
      featured: false,
      trending: true,
      variant: 3,
    },
    {
      name: "Sample Cable Clip Set",
      slug: "sample-cable-clip-set",
      brand: "Sample Brand E",
      categoryId: catDesk._id,
      shortDescription:
        "Sample content: adhesive cable clips that route charging cords neatly along the back of a desk.",
      description:
        "Sample content for local development. Cable clips keep charging cords from sliding off the desk and reduce visual clutter. Clean and dry the mounting surface first and check the cable thickness range.",
      tags: ["sample-data", "desk", "cables"],
      featured: false,
      trending: false,
      variant: 4,
    },
    {
      name: "Sample Canvas Tote Organizer",
      slug: "sample-canvas-tote-organizer",
      brand: "Sample Brand F",
      categoryId: catStudy._id,
      shortDescription:
        "Sample content: a structured tote insert that keeps notebooks, pens, and chargers sorted in one bag.",
      description:
        "Sample content for local development. A tote organizer adds a few pockets so small study items stop sinking to the bottom of a bag. Check the insert dimensions against your everyday bag before buying.",
      tags: ["sample-data", "study", "travel"],
      featured: false,
      trending: false,
      variant: 5,
    },
  ];

  const createdProducts = [];
  for (let i = 0; i < productSpecs.length; i++) {
    const spec = productSpecs[i];
    const img = await makeImage(
      `sample-prod-${i + 1}`,
      1200,
      900,
      spec.variant,
      `Sample artwork for ${spec.name}`
    );
    const secondImg = await makeImage(
      `sample-prod-${i + 1}-alt`,
      1200,
      900,
      spec.variant + 2,
      `Sample alternate artwork for ${spec.name}`
    );
    const product = await createProduct(
      {
        name: spec.name,
        slug: spec.slug,
        brand: spec.brand,
        productType: "GENERAL",
        bookDetails: {
          author: "",
          genre: "",
          edition: "",
          isbn: "",
          readingPreferences: "",
        },
        sourceInformation:
          "Clearly labeled local development sample content. This is not genuine product research or a recommendation for real purchase decisions.",
        lastReviewedAt: new Date().toISOString().slice(0, 10),
        shortDescription: spec.shortDescription,
        description: spec.description,
        categoryId: spec.categoryId,
        subcategoryId: null,
        tags: spec.tags,
        mainImageId: img._id,
        imageIds: [img._id, secondImg._id],
        recommendationReason:
          "Sample editorial note: a straightforward design that solves a common everyday organization problem without extra complexity.",
        features: ["Sample feature one", "Sample feature two", "Sample feature three"],
        benefits: ["Sample benefit: easier tidying", "Sample benefit: clearer workspace"],
        pros: ["Simple, easy-to-place design", "Everyday, practical use case"],
        cons: ["Consider your available space before ordering", "Sample note, not a product test"],
        useCases: ["Small desks", "Rental apartments", "Study corners"],
        targetAudience: ["Students", "Remote workers", "Home organizers"],
        considerations: ["Measure the space first", "Check material care instructions"],
        affiliate: { url: "", isActive: false },
        featured: spec.featured,
        trending: spec.trending,
        showOnHomepage: true,
        displayOrder: i + 1,
        status: "PUBLISHED",
        seo: { title: "", description: "", socialImageId: null },
      },
      actor
    );
    createdProducts.push(product);
  }

  console.log("Creating sample collections...");
  const col1Img = await makeImage("sample-col-desk", 1200, 900, 3, "Sample artwork for small desk setup collection");
  const col2Img = await makeImage("sample-col-hostel", 1200, 900, 5, "Sample artwork for hostel study collection");

  await createCollection(
    {
      title: "Sample Small Desk Setup",
      slug: "sample-small-desk-setup",
      description:
        "Sample collection for local development: a few practical pieces for a compact study or work desk.",
      coverImageId: col1Img._id,
      productIds: [createdProducts[0]._id, createdProducts[1]._id, createdProducts[4]._id],
      featured: true,
      displayOrder: 1,
      status: "PUBLISHED",
      seo: { title: "", description: "" },
    },
    actor
  );
  await createCollection(
    {
      title: "Sample Hostel Study Kit",
      slug: "sample-hostel-study-kit",
      description:
        "Sample collection for local development: simple study and carrying helpers for shared or compact rooms.",
      coverImageId: col2Img._id,
      productIds: [createdProducts[1]._id, createdProducts[5]._id, createdProducts[2]._id],
      featured: true,
      displayOrder: 2,
      status: "PUBLISHED",
      seo: { title: "", description: "" },
    },
    actor
  );

  console.log("Creating sample articles...");
  const art1Img = await makeImage("sample-art-desk", 1200, 750, 1, "Sample artwork for desk setup buying guide");
  const art2Img = await makeImage("sample-art-home", 1200, 750, 4, "Sample artwork for home organization buying guide");

  await createArticle(
    {
      title: "Sample Guide: Setting Up a Compact Study Desk",
      slug: "sample-guide-compact-study-desk",
      excerpt:
        "Sample article for local development: a short checklist for choosing desk organizers, lighting, and cable management.",
      content: `
        <p>This is clearly labeled sample content for local development. It is not a real product review and does not contain fabricated experiences or ratings.</p>
        <h2>Start with the space you have</h2>
        <p>Measure the desk surface, note where sockets sit, and decide which items need to stay within arm's reach. A clear plan makes it easier to choose storage that actually fits.</p>
        <h2>Choose a few practical pieces</h2>
        <ul>
          <li>A slot organizer for stationery and small accessories.</li>
          <li>A focused lamp if you study or work after dark.</li>
          <li>Simple cable clips to keep charging cords in place.</li>
        </ul>
        <h2>What to check before buying</h2>
        <table>
          <thead><tr><th>Item</th><th>Check first</th></tr></thead>
          <tbody>
            <tr><td>Organizer</td><td>Footprint and slot sizes</td></tr>
            <tr><td>Lamp</td><td>Base size and cord length</td></tr>
            <tr><td>Cable clips</td><td>Cable thickness and surface type</td></tr>
          </tbody>
        </table>
        <p>Use these notes as a starting point and adjust to your own routine.</p>
      `,
      featuredImageId: art1Img._id,
      categoryId: catStudy._id,
      tags: ["sample-data", "desk", "guide"],
      relatedProductIds: [createdProducts[0]._id, createdProducts[1]._id, createdProducts[4]._id],
      relatedCollectionIds: [],
      featured: true,
      status: "PUBLISHED",
      seo: { title: "", description: "" },
    },
    actor
  );

  await createArticle(
    {
      title: "Sample Guide: Tidy Small Spaces Without Overbuying",
      slug: "sample-guide-tidy-small-spaces",
      excerpt:
        "Sample article for local development: how to plan storage for shelves, corners, and kitchen cupboards.",
      content: `
        <p>This is sample content created for local development and visual review. It does not describe hands-on product testing.</p>
        <h2>Group items by where they are used</h2>
        <p>Storage works best when containers live close to the place an item is used. Keep like items together and leave a little breathing room on shelves.</p>
        <h2>Measure before you buy containers</h2>
        <p>Write down shelf depth, height, and width before ordering baskets or jars. A container that fits neatly will be easier to pull out and put back.</p>
        <h2>Keep it simple</h2>
        <p>Start with one shelf or corner, see what actually helps, and only then add more.</p>
      `,
      featuredImageId: art2Img._id,
      categoryId: catHome._id,
      tags: ["sample-data", "home", "guide"],
      relatedProductIds: [createdProducts[2]._id, createdProducts[3]._id],
      relatedCollectionIds: [],
      featured: false,
      status: "PUBLISHED",
      seo: { title: "", description: "" },
    },
    actor
  );

  await logActivity({
    userId: actor.id,
    actorName: actor.name,
    action: "SEED_DEVELOPMENT_SAMPLE",
    resourceType: "SETTINGS",
    resourceId: actor.id,
    description: `${actor.name} seeded clearly labeled local development sample content.`,
  });

  console.log("Sample content seeded successfully. All sample slugs start with 'sample-'.");
  console.log("Run `npm run seed:dev:clean` to remove sample content and sample images.");
}

run()
  .catch((err) => {
    console.error("Failed to seed development sample data:", err instanceof Error ? err.message : err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await disconnectDB();
  });

import "dotenv/config";
import { connectDB, disconnectDB } from "../src/lib/db";
import { UserModel } from "../src/modules/users/model";
import { MediaModel } from "../src/modules/media/model";
import { ProductModel } from "../src/modules/products/model";
import { SiteSettingsModel } from "../src/modules/settings/model";
import { getDefaultLegalContent } from "../src/modules/settings/defaults";

const SAMPLE_SOURCE = "Sample generated artwork (original, local development only)";

async function run(): Promise<void> {
  await connectDB();
  const admin = await UserModel.findOne({ role: "SUPER_ADMIN", status: "ACTIVE" })
    .sort({ createdAt: 1 })
    .lean();
  if (!admin) {
    throw new Error("No active Super Admin found. Run `npm run seed:admins` first.");
  }

  let verifiedSampleMedia = 0;
  const sampleMedia = await MediaModel.find({
    $or: [
      { source: SAMPLE_SOURCE },
      { originalFileName: /^sample[\s_-]/i },
    ],
  });
  for (const media of sampleMedia) {
    if (media.verificationStatus === "VERIFIED") continue;
    media.title =
      media.title ||
      `Sample original artwork: ${media.originalFileName.replace(/\.[^.]+$/, "")}`;
    media.source = media.source || SAMPLE_SOURCE;
    media.creator =
      media.creator || "Site editorial team (original generated sample artwork)";
    media.licenseType = media.licenseType || "ORIGINAL_WORK";
    media.licenseInformation =
      media.licenseInformation ||
      "Original generated artwork created for clearly labeled local development sample content.";
    media.attributionRequirements =
      media.attributionRequirements ||
      "None required for this original sample artwork.";
    media.commercialUse = "ALLOWED";
    media.assetType = "ORIGINAL_GRAPHIC";
    media.verificationStatus = "VERIFIED";
    media.verificationNotes =
      "Sample-only original generated graphic. Not genuine product photography and excluded from genuine readiness counts.";
    media.verifiedBy = admin._id;
    media.verifiedAt = new Date();
    await media.save();
    verifiedSampleMedia += 1;
  }

  const sampleProducts = await ProductModel.find({ slug: /^sample-/ });
  let updatedSampleProducts = 0;
  for (const product of sampleProducts) {
    product.productType = product.productType || "GENERAL";
    product.bookDetails = product.bookDetails || {
      author: "",
      genre: "",
      edition: "",
      isbn: "",
      readingPreferences: "",
    };
    product.sourceInformation =
      product.sourceInformation ||
      "Clearly labeled local development sample content. Not genuine product research or advice for real purchases.";
    product.lastReviewedAt = product.lastReviewedAt || new Date();
    await product.save();
    updatedSampleProducts += 1;
  }

  const settings = await SiteSettingsModel.findOne({ key: "default" });
  let updatedSettings = false;
  if (settings) {
    const defaults = getDefaultLegalContent();
    if (!settings.legalContent) {
      settings.legalContent = defaults;
    } else {
      if (!settings.legalContent.methodology) {
        settings.legalContent.methodology = defaults.methodology;
      }
      if (
        !settings.legalContent.affiliateDisclosure ||
        /As an Amazon Associate\s+I earn from qualifying purchases/i.test(
          settings.legalContent.affiliateDisclosure
        )
      ) {
        settings.legalContent.affiliateDisclosure = defaults.affiliateDisclosure;
      }
    }
    if (!settings.affiliateSettings) {
      settings.affiliateSettings = {
        affiliateEnabled: false,
        amazonProgramStatus: "NOT_ENROLLED",
        disclosureShort:
          "We are not yet enrolled in the Amazon Associates programme. If our application is accepted and approved, eligible links may earn a commission at no extra cost to you.",
        ctaLabel: "View on Amazon",
      };
    } else {
      if (
        !settings.affiliateSettings.amazonProgramStatus ||
        /As an Amazon Associate\s+I earn from qualifying purchases/i.test(
          settings.affiliateSettings.disclosureShort
        )
      ) {
        settings.affiliateSettings.amazonProgramStatus = "NOT_ENROLLED";
        settings.affiliateSettings.affiliateEnabled = false;
        settings.affiliateSettings.disclosureShort =
          "We are not yet enrolled in the Amazon Associates programme. If our application is accepted and approved, eligible links may earn a commission at no extra cost to you.";
      }
    }
    await settings.save();
    updatedSettings = true;
  }

  console.log(
    `Readiness backfill complete: sample media verified=${verifiedSampleMedia}, sample products updated=${updatedSampleProducts}, settings updated=${updatedSettings}.`
  );
  console.log(
    "Non-sample media remain subject to manual rights verification; no legal review date was fabricated."
  );
}

run()
  .catch((err) => {
    console.error(
      "Failed to backfill readiness data:",
      err instanceof Error ? err.message : err
    );
    process.exitCode = 1;
  })
  .finally(async () => {
    await disconnectDB();
  });

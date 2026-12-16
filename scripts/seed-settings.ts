import "dotenv/config";
import { connectDB, disconnectDB } from "../src/lib/db";
import { getOrCreateSiteSettings } from "../src/modules/settings/service";

async function run(): Promise<void> {
  try {
    await connectDB();
    const settings = await getOrCreateSiteSettings();
    console.log(
      `SiteSettings ready: "${settings.siteName}" (affiliateEnabled=${settings.affiliateSettings.affiliateEnabled})`
    );
  } finally {
    await disconnectDB();
  }
}

run().catch((err) => {
  console.error("Failed to seed SiteSettings:", err);
  process.exit(1);
});

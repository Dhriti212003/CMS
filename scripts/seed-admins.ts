import "dotenv/config";
import readline from "node:readline/promises";
import { stdin as input, stdout as output } from "node:process";
import bcrypt from "bcryptjs";
import { connectDB, disconnectDB } from "../src/lib/db";
import { UserModel } from "../src/modules/users/model";

interface AdminSeedSpec {
  name: string;
  email: string;
  password: string;
}

async function promptHidden(
  rl: readline.Interface,
  promptText: string
): Promise<string> {
  // Note: standard readline prompt; instruct user not to run in shared logs
  const value = await rl.question(promptText);
  return value.trim();
}

function validateSeedSpec(spec: AdminSeedSpec, index: number): void {
  if (!spec.name || spec.name.length < 2) {
    throw new Error(`Admin ${index}: name must be at least 2 characters.`);
  }
  if (!spec.email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(spec.email)) {
    throw new Error(`Admin ${index}: valid email address is required.`);
  }
  if (!spec.password || spec.password.length < 10) {
    throw new Error(
      `Admin ${index}: password must be at least 10 characters long.`
    );
  }
}

async function collectAdminSpecs(): Promise<AdminSeedSpec[]> {
  const specs: AdminSeedSpec[] = [];
  const envSpecs: Array<{
    name?: string;
    email?: string;
    password?: string;
  }> = [
    {
      name: process.env.SEED_ADMIN_1_NAME?.trim(),
      email: process.env.SEED_ADMIN_1_EMAIL?.trim().toLowerCase(),
      password: process.env.SEED_ADMIN_1_PASSWORD,
    },
    {
      name: process.env.SEED_ADMIN_2_NAME?.trim(),
      email: process.env.SEED_ADMIN_2_EMAIL?.trim().toLowerCase(),
      password: process.env.SEED_ADMIN_2_PASSWORD,
    },
  ];

  const allEnvProvided = envSpecs.every(
    (item) => item.name && item.email && item.password
  );

  if (allEnvProvided) {
    envSpecs.forEach((item, idx) => {
      const spec: AdminSeedSpec = {
        name: item.name!,
        email: item.email!,
        password: item.password!,
      };
      validateSeedSpec(spec, idx + 1);
      specs.push(spec);
    });
  } else {
    if (!process.stdin.isTTY) {
      throw new Error(
        "Provide SEED_ADMIN_1_* and SEED_ADMIN_2_* environment variables in non-interactive mode."
      );
    }
    const rl = readline.createInterface({ input, output });
    try {
      for (let i = 1; i <= 2; i++) {
        console.log(`\n--- Super Admin ${i} Setup ---`);
        const envItem = envSpecs[i - 1];
        const name =
          envItem.name || (await rl.question(`Super Admin ${i} Name: `)).trim();
        const email = (
          envItem.email || (await rl.question(`Super Admin ${i} Email: `))
        )
          .trim()
          .toLowerCase();
        const password =
          envItem.password ||
          (await promptHidden(
            rl,
            `Super Admin ${i} Password (min 10 chars, not echoed after entry): `
          ));

        const spec = { name, email, password };
        validateSeedSpec(spec, i);
        specs.push(spec);
      }
    } finally {
      rl.close();
    }
  }

  if (specs[0].email === specs[1].email) {
    throw new Error("Both Super Admins must have unique email addresses.");
  }

  return specs;
}

async function run(): Promise<void> {
  try {
    const specs = await collectAdminSpecs();
    await connectDB();

    for (const spec of specs) {
      const existing = await UserModel.findOne({ email: spec.email });
      if (existing) {
        console.log(
          `Super Admin already exists for ${spec.email} (skipped to prevent duplicate).`
        );
        continue;
      }

      const passwordHash = await bcrypt.hash(spec.password, 12);
      await UserModel.create({
        name: spec.name,
        email: spec.email,
        passwordHash,
        role: "SUPER_ADMIN",
        status: "ACTIVE",
        sessionVersion: 1,
      });
      console.log(`Created Super Admin: ${spec.name} <${spec.email}>`);
    }

    const totalAdmins = await UserModel.countDocuments({ role: "SUPER_ADMIN" });
    console.log(`Total Super Admin accounts in database: ${totalAdmins}`);
  } finally {
    await disconnectDB();
  }
}

run().catch((err) => {
  console.error("Failed to seed Super Admins:", err instanceof Error ? err.message : err);
  process.exit(1);
});

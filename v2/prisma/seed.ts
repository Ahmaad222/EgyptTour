import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import { createDemoFixtures, initializeDestinations, provisionFirstAdmin } from "./seed-operations";

import { demoDatabaseUrl } from "../scripts/test-database-safety.mjs";

async function main() {
  const args = process.argv.slice(2);
  const mode = args[0];
  if (args.length > 1 || (mode && mode !== "--demo" && mode !== "--first-admin")) {
    throw new Error("Expected no arguments, --demo, or --first-admin.");
  }
  // Validate the actual datasource before constructing a client or initializing destinations.
  const databaseUrl = mode === "--demo" ? demoDatabaseUrl(process.env) : undefined;
  if (!mode && process.env.SEED_DEMO === "true") {
    throw new Error("Use the explicit --demo command for authorized test fixtures.");
  }
  const prisma = new PrismaClient(databaseUrl ? { datasourceUrl: databaseUrl } : undefined);
  try {
    if (mode === "--first-admin") {
      const email = process.env.SEED_ADMIN_EMAIL?.trim().toLowerCase();
      const password = process.env.SEED_ADMIN_PASSWORD;
      if (!email || !password || (process.env.NODE_ENV === "production" && password.length < 12)) {
        throw new Error("Configure a valid first-admin identity and password.");
      }
      const hash = await bcrypt.hash(password, 12);
      await prisma.$transaction(tx => provisionFirstAdmin(tx, email, hash), { isolationLevel: "Serializable" });
    } else if (mode === "--demo") {
      const hash = await bcrypt.hash(process.env.SEED_DEMO_PASSWORD || "Demo-12345!", 12);
      await prisma.$transaction(async tx => {
        await initializeDestinations(tx);
        await createDemoFixtures(tx, hash);
      }, { isolationLevel: "Serializable" });
    } else {
      await initializeDestinations(prisma);
    }
  } finally {
    await prisma.$disconnect();
  }
}

main().catch(() => {
  console.error("Initialization failed. Check the selected mode, target, and provisioning settings.");
  process.exitCode = 1;
});

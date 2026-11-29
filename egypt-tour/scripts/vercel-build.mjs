import { spawnSync } from "node:child_process";
import { resolve } from "node:path";

function run(label, entry, args) {
  console.log(`\n> ${label}\n`);
  const result = spawnSync(process.execPath, [resolve(entry), ...args], {
    stdio: "inherit",
    env: process.env,
  });
  if (result.error) throw result.error;
  if (result.status !== 0) process.exit(result.status ?? 1);
}

const environment = process.env.VERCEL_ENV;
const isPreview = environment === "preview";
const isProduction = environment === "production";
const shouldApplyMigrations = isPreview
  || (isProduction && process.env.APPLY_PRODUCTION_MIGRATIONS === "true");

if (shouldApplyMigrations) {
  if (!process.env.DATABASE_URL) {
    throw new Error("DATABASE_URL is required when applying Vercel deployment migrations.");
  }
  run("Apply Prisma migrations", "node_modules/prisma/build/index.js", ["migrate", "deploy"]);
}

if (isPreview && process.env.ALLOW_PREVIEW_DEMO_SEED === "true" && process.env.SEED_DEMO === "true") {
  if (!process.env.SEED_ADMIN_EMAIL || !process.env.SEED_ADMIN_PASSWORD || !process.env.SEED_DEMO_PASSWORD) {
    throw new Error("Preview demo seeding requires SEED_ADMIN_EMAIL, SEED_ADMIN_PASSWORD and SEED_DEMO_PASSWORD.");
  }
  run("Seed protected Preview demo data", "node_modules/prisma/build/index.js", ["db", "seed"]);
}

run("Build Next.js application", "node_modules/next/dist/bin/next", ["build"]);

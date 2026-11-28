import { spawnSync } from "node:child_process";
import { resolve } from "node:path";

function run(label, entry, args) {
  process.stdout.write(`\n==> ${label}\n`);
  const result = spawnSync(process.execPath, [resolve(entry), ...args], {
    stdio: "inherit",
    env: process.env,
  });
  if (result.error) throw result.error;
  if (result.status !== 0) process.exit(result.status ?? 1);
}

const deploymentEnvironment = process.env.VERCEL_ENV;
if (deploymentEnvironment === "preview" || deploymentEnvironment === "production") {
  run("Apply database migrations", "node_modules/prisma/build/index.js", ["migrate", "deploy"]);
  run("Seed platform admin and approved destination content", "node_modules/prisma/build/index.js", ["db", "seed"]);
}

run("Build Next.js application", "node_modules/next/dist/bin/next", ["build"]);

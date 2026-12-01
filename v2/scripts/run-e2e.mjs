import { spawnSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { delimiter, resolve } from "node:path";
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { fileURLToPath } from "node:url";
import { demoDatabaseUrl, withRequiredTestDatabase } from "./test-database-safety.mjs";

async function runE2E() {
  await withRequiredTestDatabase(process.env, async (databaseUrl) => {
    const runId = randomUUID();
    const serverLog = resolve(tmpdir(), `egypt-tour-e2e-${runId}.log`);
    const emailPreviewFile = resolve(tmpdir(), `egypt-tour-e2e-email-previews-${runId}.json`);
    const privateUploadDirectory = resolve("test-results/private-documents");
    const env = {
      ...process.env,
      PATH: `${process.cwd()}\\node_modules\\.bin${delimiter}${process.env.PATH || ""}`,
      DATABASE_URL_TEST: databaseUrl,
      DATABASE_URL: databaseUrl,
      APP_ORIGIN: "http://localhost:3100",
      E2E_ALLOW_LOCAL_EMAIL_PREVIEW: "true",
      E2E_SERVER_LOG: serverLog,
      E2E_EMAIL_PREVIEW_FILE: emailPreviewFile,
      PRIVATE_UPLOAD_DIR: privateUploadDirectory,
      SEED_ADMIN_EMAIL: process.env.SEED_ADMIN_EMAIL || "admin@egypttour.local",
      SEED_ADMIN_PASSWORD: process.env.SEED_ADMIN_PASSWORD || "ChangeMe-Admin-123",
      SEED_DEMO: "true",
    };

    demoDatabaseUrl(env);
    const commands = [
      ["node_modules/prisma/build/index.js", "migrate", "deploy"],
      ["node_modules/prisma/build/index.js", "db", "seed", "--", "--first-admin"],
      ["node_modules/prisma/build/index.js", "db", "seed", "--", "--demo"],
      ["node_modules/next/dist/bin/next", "build"],
      ["node_modules/@playwright/test/cli.js", "test", "--config=playwright.config.ts"],
    ];

    try {
      writeFileSync(serverLog, "", { mode: 0o600 });
      writeFileSync(emailPreviewFile, "[]", { mode: 0o600 });
      mkdirSync(privateUploadDirectory, { recursive: true });

      for (const [entry, ...args] of commands) {
        const result = spawnSync(process.execPath, [resolve(entry), ...args], { stdio: "inherit", env });
        if (result.error) throw result.error;
        if (result.status !== 0) {
          if (entry.includes("playwright")) {
            try {
              const safeLogTail = readFileSync(serverLog, "utf8").split(/\r?\n/)
                .filter((line) => !line.includes("[local email preview]"))
                .slice(-60);
              console.error("Sanitized E2E server log tail:\n" + safeLogTail.join("\n"));
            } catch {
              // A failed dev-server startup may not have created the log yet.
            }
          }
          process.exitCode = result.status ?? 1;
          return;
        }
      }
    } finally {
      rmSync(serverLog, { force: true });
      rmSync(emailPreviewFile, { force: true });
    }
  });
}

const isMain = process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  runE2E().catch((error) => {
    const message = error instanceof Error ? error.message : "E2E runner failed before startup.";
    console.error(message);
    process.exitCode = 1;
  });
}

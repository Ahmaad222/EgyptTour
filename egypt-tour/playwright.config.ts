import { defineConfig, devices } from "@playwright/test";
import { requireTestDatabaseUrl } from "./scripts/test-database-safety.mjs";

const testDatabaseUrl = requireTestDatabaseUrl(process.env);
if (!process.env.E2E_EMAIL_PREVIEW_FILE) throw new Error("Run browser tests through npm run test:e2e to keep email preview links private.");

export default defineConfig({
  testDir: "./tests/e2e",
  fullyParallel: false,
  workers: 1,
  reporter: [["list"], ["html", { outputFolder: "playwright-report", open: "never" }]],
  outputDir: "test-results",
  use: {
    actionTimeout: 15_000,
    navigationTimeout: 30_000,
    baseURL: "http://localhost:3100",
    // Auth links contain one-time tokens in their query string; keep request URLs and bodies out of traces.
    trace: "off",
    screenshot: "only-on-failure",
    video: "off",
    ...devices["Desktop Chrome"],
  },
  webServer: {
    command: "node scripts/e2e-server.mjs",
    url: "http://localhost:3100/api/destinations",
    reuseExistingServer: false,
    timeout: 120_000,
    env: {
      DATABASE_URL: testDatabaseUrl,
      E2E_EMAIL_PREVIEW_FILE: process.env.E2E_EMAIL_PREVIEW_FILE,
      APP_ORIGIN: "http://localhost:3100",
      PRIVATE_UPLOAD_DIR: "test-results/private-documents",
      NODE_ENV: "production",
    },
  },
});

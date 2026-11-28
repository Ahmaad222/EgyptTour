import nextEnv from "@next/env";
import { chromium } from "@playwright/test";
import { mkdir } from "node:fs/promises";
import { resolve } from "node:path";

nextEnv.loadEnvConfig(process.cwd());
const baseUrl = process.env.APP_ORIGIN || "http://localhost:3000";
const outputDirectory = resolve("docs/phase-1-screenshots");
const credentials = [
  { role: "tourist", email: "emma@tourist.local", password: "Demo-12345!" },
  { role: "agency", email: "owner@nubiangate.local", password: "Demo-12345!" },
  { role: "admin", email: process.env.SEED_ADMIN_EMAIL, password: process.env.SEED_ADMIN_PASSWORD },
];

if (credentials.some(({ email, password }) => !email || !password)) throw new Error("Dashboard screenshot accounts are not configured.");
await mkdir(outputDirectory, { recursive: true });
const browser = await chromium.launch({ headless: true });

try {
  for (const account of credentials) {
    const context = await browser.newContext({ viewport: { width: 1440, height: 940 } });
    const page = await context.newPage();
    let loginResponse = "no login response";
    page.on("response", async (response) => {
      if (new URL(response.url()).pathname !== "/api/auth/login") return;
      const body = await response.json().catch(() => ({}));
      loginResponse = `${response.status()}${typeof body.error === "string" ? ` (${body.error})` : ""}`;
    });
    await page.goto(new URL("/login", baseUrl).toString(), { waitUntil: "domcontentloaded", timeout: 90_000 });
    await page.getByLabel("Email address").fill(account.email);
    await page.locator("input[name=password]").fill(account.password);
    const initialDataPath = account.role === "admin" ? "/api/admin" : "/api/agency";
    const initialDataResponse = account.role === "tourist" ? null : page.waitForResponse((response) => new URL(response.url()).pathname === initialDataPath, { timeout: 30_000 });
    await page.getByRole("button", { name: /log in/i }).click();
    await page.waitForURL((url) => url.pathname === "/dashboard", { timeout: 90_000 }).catch(async () => {
      const message = await page.locator("[role=alert]").textContent().catch(() => null);
      throw new Error(`${account.role} dashboard sign-in failed${message ? `: ${message}` : ` (${loginResponse})`}.`);
    });
    if (new URL(page.url()).pathname !== "/dashboard") {
      const message = await page.locator("[role=alert]").textContent().catch(() => null);
      throw new Error(`${account.role} dashboard sign-in failed${message ? `: ${message}` : ` (${loginResponse})`}.`);
    }
    await page.getByRole("heading", { name: /welcome,/i }).waitFor({ state: "visible", timeout: 20_000 });
    await page.locator(".metric-row").first().waitFor({ state: "visible", timeout: 20_000 });
    if (account.role === "tourist") {
      const touristArea = page.getByRole("button", { name: "Tourist area" });
      if (await touristArea.count()) await touristArea.click();
      await page.waitForResponse((response) => new URL(response.url()).pathname === "/api/bookings", { timeout: 30_000 });
    } else {
      await initialDataResponse;
    }
    await page.waitForTimeout(250);
    await page.evaluate(() => {
      document.querySelectorAll(".dashboard-head .page-title,.panel p.form-hint,.panel input:not([type=checkbox]):not([type=file]),.panel textarea,.panel select,td").forEach((element) => element.classList.add("screenshot-redaction"));
      document.querySelectorAll("nextjs-portal").forEach((element) => element.classList.add("screenshot-dev-tools"));
      const profilePanel = [...document.querySelectorAll(".panel")].find((panel) => panel.querySelector("h2")?.textContent?.trim() === "Your profile");
      profilePanel?.querySelectorAll("p").forEach((element) => element.classList.add("screenshot-redaction"));
    });
    await page.addStyleTag({ content: ".screenshot-redaction{filter:blur(7px)!important;user-select:none!important}.screenshot-dev-tools,nextjs-portal{display:none!important}" });

    for (const width of [1440, 390]) {
      await page.setViewportSize({ width, height: width < 500 ? 844 : 940 });
      await page.waitForTimeout(350);
      const documentWidth = await page.evaluate(() => document.documentElement.scrollWidth);
      if (documentWidth > width) throw new Error(`${account.role} dashboard overflows at ${width}px (${documentWidth}px).`);
      await page.screenshot({ path: resolve(outputDirectory, `dashboard-${account.role}-${width}.png`), fullPage: true, animations: "disabled" });
    }
    await page.evaluate(async () => fetch("/api/auth/logout", { method: "POST" }));
    await context.close();
  }
  console.log(`Captured tourist, agency, and admin dashboard screenshots in ${outputDirectory}.`);
} finally {
  await browser.close();
}

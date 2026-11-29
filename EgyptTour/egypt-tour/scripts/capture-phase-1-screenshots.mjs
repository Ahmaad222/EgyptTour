import { mkdir } from "node:fs/promises";
import { resolve } from "node:path";
import { chromium } from "@playwright/test";

const baseUrl = process.env.APP_ORIGIN || "http://localhost:3000";
const outputDirectory = resolve("docs/phase-1-screenshots");
const widths = [1440, 1024, 768, 390, 360];
const browserErrors = [];
await mkdir(outputDirectory, { recursive: true });

const browser = await chromium.launch({ headless: true });
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 940 }, deviceScaleFactor: 1 });
  page.on("pageerror", (error) => browserErrors.push(error.message));
  page.on("console", (message) => { if (message.type() === "error") browserErrors.push(message.text()); });

  async function visit(route) {
    const response = await page.goto(new URL(route, baseUrl).toString(), { waitUntil: "networkidle", timeout: 45_000 });
    if (!response || response.status() >= 400) throw new Error(`${route} returned ${response?.status() ?? "no response"}`);
    await page.locator("h1").first().waitFor({ state: "visible", timeout: 15_000 });
    await page.addStyleTag({ content: "nextjs-portal{display:none!important}" });
    await page.evaluate(async () => {
      const images = [...document.images];
      for (const image of images) image.loading = "eager";
      await Promise.all(images.map((image) => image.decode().catch(() => undefined)));
    });
    const brokenImages = await page.evaluate(() => [...document.images].filter((image) => image.naturalWidth === 0).map((image) => image.currentSrc || image.src));
    if (brokenImages.length) throw new Error(`${route} contains unloaded local images: ${brokenImages.join(", ")}`);
    return response;
  }

  async function assertNoOverflow(route, width) {
    const widthInDocument = await page.evaluate(() => document.documentElement.scrollWidth);
    if (widthInDocument > width) throw new Error(`${route} overflows at ${width}px (document is ${widthInDocument}px)`);
  }

  for (const width of widths) {
    await page.setViewportSize({ width, height: width < 500 ? 844 : 940 });
    await visit("/");
    await assertNoOverflow("/", width);
    await page.screenshot({ path: resolve(outputDirectory, `home-${width}.png`), fullPage: true, animations: "disabled" });
  }

  const listingRoutes = ["/destinations", "/guides", "/tours", "/login", "/register", "/register/agency", "/forgot-password", "/reset-password", "/verify"];
  for (const width of widths) {
    await page.setViewportSize({ width, height: width < 500 ? 844 : 940 });
    for (const route of listingRoutes) {
      await visit(route);
      await assertNoOverflow(route, width);
      if (width === 1440 || width === 390) {
        const name = route.slice(1).replaceAll("/", "-") || "home";
        await page.screenshot({ path: resolve(outputDirectory, `${name}-${width}.png`), fullPage: true, animations: "disabled" });
      }
    }
  }

  await page.setViewportSize({ width: 1440, height: 940 });
  await visit("/destinations");
  const destinationHref = await page.locator("a.destination-card").first().getAttribute("href");
  if (destinationHref) {
    await visit(destinationHref);
    for (const width of widths) {
      await page.setViewportSize({ width, height: width < 500 ? 844 : 940 });
      await assertNoOverflow(destinationHref, width);
      if (width === 1440 || width === 390) await page.screenshot({ path: resolve(outputDirectory, `destination-detail-${width}.png`), fullPage: true, animations: "disabled" });
    }
  }

  await page.setViewportSize({ width: 1440, height: 940 });
  await visit("/guides");
  const guideHref = await page.locator("a.guide-card").first().getAttribute("href");
  if (guideHref) {
    await visit(guideHref);
    for (const width of widths) {
      await page.setViewportSize({ width, height: width < 500 ? 844 : 940 });
      await assertNoOverflow(guideHref, width);
      if (width === 1440 || width === 390) await page.screenshot({ path: resolve(outputDirectory, `guide-detail-${width}.png`), fullPage: true, animations: "disabled" });
    }
  }

  await page.setViewportSize({ width: 1440, height: 940 });
  await visit("/tours");
  const tourHref = await page.locator("a.tour-card").first().getAttribute("href");
  if (tourHref) {
    await visit(tourHref);
    for (const width of widths) {
      await page.setViewportSize({ width, height: width < 500 ? 844 : 940 });
      await assertNoOverflow(tourHref, width);
      if (width === 1440 || width === 390) await page.screenshot({ path: resolve(outputDirectory, `tour-detail-${width}.png`), fullPage: true, animations: "disabled" });
    }
  }

  await page.setViewportSize({ width: 390, height: 844 });
  await visit("/");
  await page.getByRole("button", { name: "Open navigation" }).click();
  if (await page.getByRole("button", { name: "Close navigation" }).getAttribute("aria-expanded") !== "true") throw new Error("Mobile navigation did not open.");
  await page.keyboard.press("Escape");
  if (await page.getByRole("button", { name: "Open navigation" }).getAttribute("aria-expanded") !== "false") throw new Error("Mobile navigation did not close on Escape.");

  await page.setViewportSize({ width: 1440, height: 940 });
  await visit("/");
  await page.getByRole("tab", { name: "Find a guide" }).click();
  const city = await page.locator(".discovery-search select[name=city] option").nth(1).getAttribute("value");
  if (city) {
    await page.locator(".discovery-search select[name=city]").selectOption(city);
    await page.getByRole("button", { name: "Search guides" }).click();
    await page.waitForURL((url) => url.pathname === "/guides" && Boolean(url.searchParams.get("city")));
    await page.locator(".results-bar").waitFor({ state: "visible" });
  }

  if (browserErrors.length) throw new Error(`Browser errors: ${browserErrors.join(" | ")}`);
  console.log(`Captured responsive marketplace screenshots in ${outputDirectory}`);
  console.log(`Verified pages at ${widths.join(", ")}px, mobile navigation and live guide search.`);
} finally {
  await browser.close();
}

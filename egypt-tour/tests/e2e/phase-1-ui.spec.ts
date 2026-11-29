import { expect, test } from "@playwright/test";
import { mkdir } from "node:fs/promises";
import { resolve } from "node:path";

const screenshotDirectory = resolve("docs/phase-1-screenshots");
const phase3ScreenshotDirectory = resolve("docs/phase-3-screenshots");
const demoPassword = process.env.SEED_DEMO_PASSWORD ?? "Demo-12345!";
const viewports = [1440, 1024, 768, 390, 360];
const publicRoutes = ["/", "/destinations", "/guides", "/tours", "/login", "/register", "/register/agency", "/forgot-password", "/reset-password", "/verify"];

test("public pages stay within the viewport at required widths and save visual evidence", async ({ page }) => {
  await mkdir(screenshotDirectory, { recursive: true });

  for (const width of viewports) {
    await page.setViewportSize({ width, height: 940 });
    for (const route of publicRoutes) {
      const response = await page.goto(route);
      expect(response?.status(), `${route} at ${width}px`).toBe(200);
      await expect(page.locator("h1").first(), `${route} should have a page heading`).toBeVisible();
      const scrollWidth = await page.evaluate(() => document.documentElement.scrollWidth);
      expect(scrollWidth, `${route} has horizontal overflow at ${width}px`).toBeLessThanOrEqual(width);
    }
    await page.goto("/");
    await expect(page.getByRole("heading", { name: "Discover Egypt. Make it yours." })).toBeVisible();
    await page.screenshot({ path: resolve(screenshotDirectory, `home-${width}.png`), fullPage: true, animations: "disabled" });
  }

  for (const [width, routes] of [[1440, ["/destinations", "/guides", "/tours", "/login"]], [390, ["/destinations", "/guides", "/tours", "/login"]]] as const) {
    await page.setViewportSize({ width, height: 940 });
    for (const route of routes) {
      await page.goto(route);
      await expect(page.locator("main h1").first()).toBeVisible();
      await page.screenshot({ path: resolve(screenshotDirectory, `${route.slice(1).replaceAll("/", "-") || "home"}-${width}.png`), fullPage: true, animations: "disabled" });
    }
  }

  await page.setViewportSize({ width: 1440, height: 940 });
  await page.goto("/guides");
  const guideHref = await page.locator("a.guide-card").first().getAttribute("href");
  if (guideHref) {
    await page.goto(guideHref);
    await expect(page.getByRole("heading", { name: "Request a booking" })).toBeVisible();
    await page.screenshot({ path: resolve(screenshotDirectory, "guide-detail-1440.png"), fullPage: true, animations: "disabled" });
    await page.setViewportSize({ width: 390, height: 844 });
    await page.screenshot({ path: resolve(screenshotDirectory, "guide-detail-390.png"), fullPage: true, animations: "disabled" });
  }

  await page.setViewportSize({ width: 1440, height: 940 });
  await page.goto("/tours");
  const tourHref = await page.locator("a.tour-card").first().getAttribute("href");
  if (tourHref) {
    await page.goto(tourHref);
    await expect(page.getByRole("heading", { name: "Choose a local guide." })).toBeVisible();
    await expect(page.locator(".tour-detail-hero__photo img")).toBeVisible();
    await page.screenshot({ path: resolve(screenshotDirectory, "tour-detail-1440.png"), fullPage: true, animations: "disabled" });
    await page.setViewportSize({ width: 390, height: 844 });
    await page.screenshot({ path: resolve(screenshotDirectory, "tour-detail-390.png"), fullPage: true, animations: "disabled" });
  }
});

test("mobile navigation and live guide search submit to the supported route", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  const menu = page.getByRole("button", { name: "Open navigation" });
  await menu.click();
  await expect(page.getByRole("button", { name: "Close navigation" })).toHaveAttribute("aria-expanded", "true");
  await page.keyboard.press("Escape");
  await expect(page.getByRole("button", { name: "Open navigation" })).toHaveAttribute("aria-expanded", "false");

  await page.setViewportSize({ width: 1440, height: 940 });
  await page.goto("/");
  await page.getByRole("tab", { name: "Find a guide" }).click();
  const citySelect = page.locator(".discovery-search select[name=city]");
  const cityOptions = await citySelect.locator("option").count();
  if (cityOptions > 1) {
    await citySelect.selectOption({ index: 1 });
    await page.getByRole("button", { name: "Search guides" }).click();
    await expect(page).toHaveURL(/\/guides\?city=/);
    await expect(page.locator(".results-bar")).toBeVisible();
  }
});


test("English is the default and Arabic selection persists with a true RTL document", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 940 });
  await page.goto("/");
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  await expect(page.locator("html")).toHaveAttribute("dir", "ltr");
  await expect(page.getByRole("heading", { name: "Discover Egypt. Make it yours." })).toBeVisible();

  await page.getByRole("button", { name: "العربية" }).click();
  await expect(page.locator("html")).toHaveAttribute("lang", "ar");
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
  await expect(page.getByRole("heading", { name: "اكتشف مصر. عِشها بطريقتك." })).toBeVisible();

  await page.goto("/tours");
  await expect(page.locator("html")).toHaveAttribute("lang", "ar");
  await expect(page.getByRole("heading", { name: "رحلات تحمل روح المكان." })).toBeVisible();

  await page.getByRole("button", { name: "EN", exact: true }).click();
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  await expect(page.locator("html")).toHaveAttribute("dir", "ltr");
  await expect(page.getByRole("heading", { name: "Journeys with a sense of place." })).toBeVisible();
});


test("tourist and agency dashboards use real navigation labels in English and Arabic", async ({ browser, page }) => {
  await mkdir(phase3ScreenshotDirectory, { recursive: true });
  await page.setViewportSize({ width: 1440, height: 940 });
  await page.goto("/login");
  await page.getByLabel("Email address").fill("emma@tourist.local");
  await page.getByLabel("Password", { exact: true }).fill(demoPassword);
  await page.getByRole("button", { name: "Log in" }).click();
  await expect(page).toHaveURL(/\/dashboard$/);
  const touristShortcuts = page.getByRole("region", { name: "EXPLORE EGYPT TOUR" });
  await expect(touristShortcuts.getByRole("link", { name: "Explore destinations" })).toBeVisible();
  await expect(touristShortcuts.getByRole("link", { name: "Explore journeys" })).toBeVisible();
  await expect(touristShortcuts.getByRole("link", { name: "Find guides" })).toBeVisible();
  await expect(page.getByText("$3", { exact: true })).toHaveCount(0);
  await page.screenshot({ path: resolve(phase3ScreenshotDirectory, "tourist-dashboard-en.png"), fullPage: true, animations: "disabled" });

  await page.getByRole("button", { name: "العربية" }).click();
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
  await expect(page.getByRole("heading", { name: "ملفك الشخصي" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "حجوزاتك" })).toBeVisible();
  const touristShortcutsArabic = page.getByRole("region", { name: "استكشف إيجيبت تور" });
  await expect(touristShortcutsArabic.getByRole("link", { name: "استكشف الوجهات" })).toBeVisible();
  await page.screenshot({ path: resolve(phase3ScreenshotDirectory, "tourist-dashboard-ar.png"), fullPage: true, animations: "disabled" });

  const agencyPage = await browser.newPage();
  await agencyPage.setViewportSize({ width: 1440, height: 940 });
  await agencyPage.goto("/login");
  await agencyPage.getByLabel("Email address").fill("owner@nilehorizon.local");
  await agencyPage.getByLabel("Password", { exact: true }).fill(demoPassword);
  await agencyPage.getByRole("button", { name: "Log in" }).click();
  await expect(agencyPage).toHaveURL(/\/dashboard$/);
  await expect(agencyPage.getByRole("heading", { name: "Nile Horizon Tours" })).toBeVisible();
  const agencyShortcuts = agencyPage.getByRole("navigation", { name: "Agency shortcuts" });
  await expect(agencyShortcuts.getByRole("link", { name: "Find guides" })).toBeVisible();
  await expect(agencyPage.getByText("$3", { exact: true })).toHaveCount(0);
  await agencyPage.screenshot({ path: resolve(phase3ScreenshotDirectory, "agency-dashboard-en.png"), fullPage: true, animations: "disabled" });
  await agencyPage.getByRole("button", { name: "العربية" }).click();
  await expect(agencyPage.locator("html")).toHaveAttribute("dir", "rtl");
  await expect(agencyPage.getByRole("heading", { name: "إضافة مرشد" })).toBeVisible();
  const agencyShortcutsArabic = agencyPage.getByRole("navigation", { name: "اختصارات الوكالة" });
  await expect(agencyShortcutsArabic.getByRole("link", { name: "اعثر على مرشد" })).toBeVisible();
  await expect(agencyPage.getByRole("heading", { name: "طلبات الحجز الواردة" })).toBeVisible();
  await expect(agencyPage.getByText("$3", { exact: true })).toHaveCount(0);
  await agencyPage.screenshot({ path: resolve(phase3ScreenshotDirectory, "agency-dashboard-ar.png"), fullPage: true, animations: "disabled" });
  await agencyPage.close();
});

import { test, expect, type Page } from "@playwright/test";
import { PrismaClient } from "@prisma/client";
import { randomUUID } from "node:crypto";
import { readFile, writeFile } from "node:fs/promises";
import bcrypt from "bcryptjs";
import { deletePrivateFile, savePrivateFile } from "@/lib/storage";
import { requireTestDatabaseUrl } from "../../scripts/test-database-safety.mjs";

const databaseUrl = requireTestDatabaseUrl(process.env);
const prisma = new PrismaClient({ datasources: { db: { url: databaseUrl } } });
const marker = randomUUID().slice(0, 8);
const touristEmail = `e2e-tourist-${marker}@example.local`;
const uiTouristEmail = `e2e-ui-tourist-${marker}@example.local`;
const ownerEmail = `e2e-owner-${marker}@example.local`;
const ownerBEmail = `e2e-owner-b-${marker}@example.local`;
const staffAEmail = `e2e-staff-a-${marker}@example.local`;
const roleProbeEmail = `e2e-role-probe-${marker}@example.local`;
const ownerBPassword = "E2E-Owner-B-Password-123!";
const staffAPassword = "E2E-Staff-A-Password-123!";
const touristPassword = "E2E-Tourist-Password-123!";
const uiTouristPassword = "E2E-UI-Tourist-Password-123!";
const ownerPassword = "E2E-Owner-Password-123!";
const agencyName = `E2E Agency ${marker}`;
const guideName = `E2E Guide ${marker}`;
const tourName = `E2E Cairo Tour ${marker}`;
const emailPreviewFile = process.env.E2E_EMAIL_PREVIEW_FILE;
const browserErrors: string[] = [];
const privateFileKeys: string[] = [];

async function takeEmailPreview(kind: "Verify" | "Password reset", email: string) {
  if (!emailPreviewFile) throw new Error("The E2E email preview bridge is unavailable.");
  let result = "";
  await expect.poll(async () => {
    try {
      const entries = JSON.parse(await readFile(emailPreviewFile, "utf8")) as Array<{ kind: string; email: string; code: string }>;
      const index = entries.findLastIndex((entry) => entry.kind === kind && entry.email === email);
      if (index < 0) return "";
      result = entries[index].code;
      entries.splice(index, 1);
      await writeFile(emailPreviewFile, JSON.stringify(entries), { mode: 0o600 });
      return result;
    } catch { return ""; }
  }, { timeout: 20_000 }).not.toBe("");
  return result;
}

async function takeVerificationCode(email: string) { return takeEmailPreview("Verify", email); }
async function takePasswordResetCode(email: string) { return takeEmailPreview("Password reset", email); }

async function verifyCode(page: Page, email: string, code: string, expectedStatus: number) {
  const response = await page.request.post("/api/auth/verify", {
    headers: { origin: "http://localhost:3100" },
    data: { email, code },
  });
  expect(response.status(), `email verification for ${email}`).toBe(expectedStatus);
}

async function verifyFromDevelopmentEmail(page: Page, email: string) {
  const code = await takeVerificationCode(email);
  const response = await page.request.post("/api/auth/verify", {
    headers: { origin: "http://localhost:3100" },
    data: { email, code },
  });
  expect(response.status(), `email verification for ${email}`).toBe(200);
  await page.goto("/dashboard");
}

async function watchErrors(page: Page) {
  let expectedAuthBadRequestConsoleMessages = 0;
  page.on("pageerror", (error) => browserErrors.push(error.message));
  page.on("console", (message) => {
    if (message.type() !== "error") return;
    if (message.text().includes("server responded with a status of 400 (Bad Request)") && expectedAuthBadRequestConsoleMessages > 0) {
      expectedAuthBadRequestConsoleMessages -= 1;
      return;
    }
    browserErrors.push(message.text());
  });
  page.on("requestfailed", (request) => {
    const failure = request.failure()?.errorText || "request failed";
    if (request.url().includes("/api/") && failure !== "net::ERR_ABORTED") browserErrors.push(`${request.method()} ${request.url()}: ${failure}`);
  });
  page.on("response", (response) => {
    const url = new URL(response.url());
    if (response.status() === 400 && ["/api/auth/verify", "/api/auth/password-reset"].includes(url.pathname)) {
      expectedAuthBadRequestConsoleMessages += 1;
    }
    if (url.pathname.startsWith("/api/") && response.status() >= 500) browserErrors.push(`${response.status()} ${url.pathname}`);
  });
}

async function cleanup() {
  const agency = await prisma.agency.findFirst({ where: { email: ownerEmail }, select: { id: true } });
  const agencyB = await prisma.agency.findFirst({ where: { email: ownerBEmail }, select: { id: true } });
  const tourist = await prisma.user.findUnique({ where: { email: touristEmail }, select: { id: true } });
  const uiTourist = await prisma.user.findUnique({ where: { email: uiTouristEmail }, select: { id: true } });
  const owner = await prisma.user.findUnique({ where: { email: ownerEmail }, select: { id: true } });
  const ownerB = await prisma.user.findUnique({ where: { email: ownerBEmail }, select: { id: true } });
  const staffA = await prisma.user.findUnique({ where: { email: staffAEmail }, select: { id: true } });
  const roleProbe = await prisma.user.findUnique({ where: { email: roleProbeEmail }, select: { id: true } });
  const agencyId = agency?.id;
  const ownerId = owner?.id;
  const touristId = tourist?.id;
  const agencyBId = agencyB?.id;
  const ownerBId = ownerB?.id;
  const staffAId = staffA?.id;
  const agencyIds = [agencyId, agencyBId].filter((id): id is string => !!id);
  if (agencyIds.length) await prisma.commissionEntry.deleteMany({ where: { agencyId: { in: agencyIds } } });
  await prisma.commissionRule.deleteMany({ where: { name: { contains: marker } } });
  await Promise.all(privateFileKeys.splice(0).map((key) => deletePrivateFile(key)));
  if (agencyId) {
    const guides = await prisma.guideProfile.findMany({ where: { agencyId }, select: { id: true } });
    const guideIds = guides.map((guide) => guide.id);
    await prisma.booking.deleteMany({ where: { OR: [{ agencyId }, ...(touristId ? [{ touristId }] : [])] } });
    if (touristId) await prisma.guideRequest.deleteMany({ where: { touristId } });
    await prisma.auditLog.deleteMany({ where: { OR: [{ agencyId }, ...(ownerId ? [{ actorUserId: ownerId }] : [])] } });
    await prisma.agencyDocument.deleteMany({ where: { agencyId } });
    if (guideIds.length) await prisma.document.deleteMany({ where: { guideId: { in: guideIds } } });
    await prisma.tour.deleteMany({ where: { agencyId } });
    await prisma.guideProfile.deleteMany({ where: { agencyId } });
    await prisma.agencyMember.deleteMany({ where: { agencyId } });
    await prisma.agency.deleteMany({ where: { id: agencyId } });
  }
  if (agencyBId) {
    await prisma.agencyDocument.deleteMany({ where: { agencyId: agencyBId } });
    await prisma.auditLog.deleteMany({ where: { agencyId: agencyBId } });
    await prisma.agencyMember.deleteMany({ where: { agencyId: agencyBId } });
    await prisma.agency.deleteMany({ where: { id: agencyBId } });
  }
  const userIds = [touristId, uiTourist?.id, ownerId, ownerBId, staffAId, roleProbe?.id].filter((id): id is string => !!id);
  if (userIds.length) await prisma.auditLog.deleteMany({ where: { actorUserId: { in: userIds } } });
  if (ownerId) await prisma.user.deleteMany({ where: { id: ownerId } });
  if (ownerBId) await prisma.user.deleteMany({ where: { id: ownerBId } });
  if (staffAId) await prisma.user.deleteMany({ where: { id: staffAId } });
  if (touristId) await prisma.user.deleteMany({ where: { id: touristId } });
  if (uiTourist) await prisma.user.deleteMany({ where: { id: uiTourist.id } });
}

test.afterAll(async () => { await cleanup(); await prisma.$disconnect(); });

test("tourist and agency registration through confirmed and cancelled bookings", async ({ browser }) => {
  test.setTimeout(300_000);
  const page = await browser.newPage();
  await watchErrors(page);
  const mainFramePaths: string[] = [];
  page.on("framenavigated", (frame) => {
    if (frame === page.mainFrame()) mainFramePaths.push(new URL(frame.url()).pathname);
  });
  try {
    const anonymous = await browser.newPage();
    await anonymous.goto("/dashboard");
    await expect(anonymous.getByRole("heading", { name: "Log in" })).toBeVisible();
    expect((await anonymous.request.get("/api/bookings")).status()).toBe(401);
    expect((await anonymous.request.get("/api/admin")).status()).toBe(401);
    expect((await anonymous.request.get("/api/favorites")).status()).toBe(401);
    expect((await anonymous.request.get("/api/suggestions")).status()).toBe(401);
    await anonymous.close();

    expect((await page.request.post("/api/auth/login", { data: { email: "origin-check@example.local", password: "not-a-real-password" } })).status()).toBe(403);
    expect((await page.request.post("/api/auth/login", { headers: { origin: "https://attacker.example" }, data: { email: "origin-check@example.local", password: "not-a-real-password" } })).status()).toBe(403);
    const limitedEmail = `limited-${marker}@example.local`;
    const failures = await Promise.all(Array.from({ length: 11 }, (_, index) => page.request.post("/api/auth/login", { headers: { origin: "http://localhost:3100", "x-forwarded-for": `198.51.100.${index + 1}` }, data: { email: limitedEmail, password: "incorrect-password" } })));
    expect(failures.map((response) => response.status()).sort((a, b) => a - b)).toEqual([...Array(10).fill(401), 429]);

    const roleProbePage = await browser.newPage();
    const escalationAttempt = await roleProbePage.request.post("/api/auth/register", { headers: { origin: "http://localhost:3100" }, data: { name: "Role Escalation Probe", email: roleProbeEmail, password: "Role-Probe-Password-123!", platformRole: "SUPER_ADMIN" } });
    expect(escalationAttempt.status()).toBe(201);
    expect((await prisma.user.findUniqueOrThrow({ where: { email: roleProbeEmail }, select: { platformRole: true } })).platformRole).toBe("USER");
    await roleProbePage.close();

    await page.goto("/register");
    await expect(page.getByLabel("Full name")).toBeVisible();
    await page.getByLabel("Full name").fill("E2E Tourist");
    await page.getByLabel("Email address").fill(touristEmail);
    await page.getByLabel("Password", { exact: true }).fill(touristPassword);
    if ((await page.getByLabel("Email address").inputValue()) !== touristEmail) {
      throw new Error(`Registration form reset unexpectedly at ${new URL(page.url()).pathname}; main-frame history: ${mainFramePaths.join(" -> ")}`);
    }
    await expect(page.getByLabel("Email address")).toHaveValue(touristEmail);
    const touristRegistration = page.waitForResponse((response) => response.url().includes("/api/auth/register"), { timeout: 30_000 });
    await page.getByRole("button", { name: "Create account" }).click();
    expect((await touristRegistration).status()).toBe(201);
    await expect(page).toHaveURL((url) => url.pathname === "/verify" && url.searchParams.get("email") === touristEmail);
    const oldVerifyCode = await takeVerificationCode(touristEmail);
    const resend = await page.request.post("/api/auth/verification-resend", { headers: { origin: "http://localhost:3100" }, data: { email: touristEmail } });
    expect(resend.status(), await resend.text()).toBe(200);
    let newVerifyCode = await takeVerificationCode(touristEmail);
    for (let attempt = 0; newVerifyCode === oldVerifyCode && attempt < 2; attempt += 1) {
      const anotherResend = await page.request.post("/api/auth/verification-resend", { headers: { origin: "http://localhost:3100" }, data: { email: touristEmail } });
      expect(anotherResend.status(), await anotherResend.text()).toBe(200);
      newVerifyCode = await takeVerificationCode(touristEmail);
    }
    expect(newVerifyCode).not.toBe(oldVerifyCode);
    await verifyCode(page, touristEmail, oldVerifyCode, 400);
    await verifyCode(page, touristEmail, newVerifyCode, 200);
    await page.goto("/dashboard");
    await expect(page.getByRole("heading", { name: /Welcome, E2E/ })).toBeVisible();
    console.info("[E2E checkpoint] tourist registration and OTP verification complete");
    await expect(page.getByText("Verify your email before creating bookings or changing agency data.")).toHaveCount(0);
    await page.screenshot({ path: "test-results/tourist-dashboard.png", fullPage: true });
    const touristId = (await prisma.user.findFirstOrThrow({ where: { email: touristEmail }, select: { id: true } })).id;

    const ownerPage = await browser.newPage(); await watchErrors(ownerPage);
    await ownerPage.goto("/register/agency");
    await ownerPage.getByLabel("Your name").fill("E2E Agency Owner");
    await ownerPage.getByLabel("Work email").fill(ownerEmail);
    await ownerPage.getByLabel("Password (10+ characters)").fill(ownerPassword);
    await ownerPage.getByLabel("Agency name").fill(agencyName);
    await ownerPage.getByLabel("Phone").fill("+201000000000");
    await ownerPage.getByLabel("City").fill("Cairo");
    await ownerPage.getByLabel("Address").fill("Cairo, Egypt");
    await ownerPage.getByLabel("License number").fill(`E2E-${marker}`);
    await ownerPage.getByRole("button", { name: /Register agency/ }).click();
    await expect(ownerPage).toHaveURL((url) => url.pathname === "/dashboard");
    await verifyFromDevelopmentEmail(ownerPage, ownerEmail);
    await ownerPage.goto("/dashboard");
    await expect(ownerPage.getByText("Verify your email before creating bookings or changing agency data.")).toHaveCount(0);
    await expect(ownerPage.getByRole("heading", { name: agencyName })).toBeVisible();
    console.info("[E2E checkpoint] agency registration and OTP verification complete");
    await ownerPage.screenshot({ path: "test-results/agency-dashboard.png", fullPage: true });
    console.info("[E2E checkpoint] agency dashboard screenshot complete");

    console.info("[E2E checkpoint] starting guide creation");
    const guideForm = ownerPage.getByRole("heading", { name: "Add a guide" }).locator("..").locator("form");
    await guideForm.getByLabel("Name").fill(guideName);
    console.info("[E2E checkpoint] guide name filled");
    await guideForm.getByLabel("Bio").fill("A local Egypt guide for browser workflow verification.");
    console.info("[E2E checkpoint] guide bio filled");
    await guideForm.getByLabel("Experience years").fill("8");
    console.info("[E2E checkpoint] guide experience filled");
    await guideForm.getByLabel("Languages, comma separated").fill("English, Arabic");
    console.info("[E2E checkpoint] guide languages filled");
    await guideForm.getByLabel("Cities, comma separated").fill("Cairo & Giza");
    console.info("[E2E checkpoint] guide cities filled");
    await guideForm.getByLabel("Daily price USD").fill("100");
    console.info("[E2E checkpoint] guide price filled");
    await guideForm.getByRole("button", { name: "Add guide" }).click();
    console.info("[E2E checkpoint] guide submit complete");
    await expect(ownerPage.getByRole("heading", { name: new RegExp(guideName) })).toBeVisible();

    console.info("[E2E checkpoint] starting private experience creation");
    const tourForm = ownerPage.getByRole("heading", { name: "Publish a private experience" }).locator("..").locator("form").first();
    await tourForm.getByLabel("English name").fill(tourName);
    console.info("[E2E checkpoint] tour English name filled");
    await tourForm.getByLabel("Arabic name").fill(`رحلة خاصة ${marker}`);
    await tourForm.getByLabel("English description").fill("A private Cairo experience for browser workflow verification.");
    await tourForm.getByLabel("Arabic description").fill("تجربة خاصة في القاهرة لاختبار الحجز.");
    await tourForm.getByLabel("City").selectOption("Cairo & Giza");
    await tourForm.getByLabel("Kind").selectOption("TOUR");
    await tourForm.getByLabel("Category").selectOption("Art, Culture & History");
    await tourForm.getByLabel("Price USD").fill("75");
    await tourForm.getByLabel("Price model").selectOption("PER_GROUP");
    await tourForm.getByLabel("Maximum party size").fill("8");
    await tourForm.getByLabel("Duration", { exact: true }).fill("1 day");
    await tourForm.getByLabel("Duration days").fill("1");
    await tourForm.getByLabel("Meeting point").fill("Cairo, Egypt");
    await tourForm.getByLabel("Included (one per line)", { exact: true }).fill("Private local guide\nPrivate transport");
    await tourForm.getByLabel("Not included (one per line)", { exact: true }).fill("Admission tickets\nPersonal expenses");
    await tourForm.getByLabel("Cancellation policy").fill("Free cancellation up to 24 hours before departure.");
    console.info("[E2E checkpoint] private experience details filled");
    await tourForm.getByRole("button", { name: "Publish private experience" }).click();
    console.info("[E2E checkpoint] private experience submit complete");
    await expect(ownerPage.getByText(new RegExp(tourName))).toBeVisible();
    console.info("[E2E checkpoint] guide and tour creation complete");
    const dbAgency = await prisma.agency.findFirstOrThrow({ where: { email: ownerEmail }, select: { id: true } });
    const dbGuide = await prisma.guideProfile.findFirstOrThrow({ where: { agencyId: dbAgency.id, name: guideName }, select: { id: true } });
    const dbTour = await prisma.tour.findFirstOrThrow({ where: { agencyId: dbAgency.id, name: tourName }, select: { id: true } });
    const ownerAvailability = await ownerPage.request.put(`/api/guides/${dbGuide.id}/availability`, { headers: { origin: "http://localhost:3100" }, data: { workingDays: [0, 1, 2, 3, 4, 5, 6], blockedDates: [] } });
    expect(ownerAvailability.status()).toBe(200);
    expect((await ownerPage.request.patch("/api/agency", { headers: { origin: "http://localhost:3100" }, data: { agencyId: dbAgency.id, name: agencyName, description: "Owner-managed E2E agency.", phone: "+201000000000", address: "Cairo, Egypt", city: "Cairo" } })).status()).toBe(200);
    expect((await ownerPage.request.patch(`/api/guides/${dbGuide.id}`, { headers: { origin: "http://localhost:3100" }, data: { name: guideName, bio: "A local Egypt guide for browser workflow verification.", yearsExperience: 8, languages: ["English", "Arabic"], cities: ["Cairo & Giza"], pricePerDay: 100, currency: "USD" } })).status()).toBe(200);
    expect((await ownerPage.request.patch(`/api/tours/${dbTour.id}`, { headers: { origin: "http://localhost:3100" }, data: { name: tourName, description: "A Cairo day tour for browser verification.", city: "Cairo & Giza", kind: "TOUR", price: 75, duration: "1 day", durationDays: 1, isActive: true, currency: "USD" } })).status()).toBe(200);
    expect((await prisma.user.findUniqueOrThrow({ where: { email: touristEmail }, select: { platformRole: true } })).platformRole).toBe("USER");
    expect((await page.request.get(`/api/agency?agencyId=${dbAgency.id}`)).status()).toBe(403);
    expect((await page.request.patch("/api/agency", { headers: { origin: "http://localhost:3100" }, data: { agencyId: dbAgency.id, name: agencyName, phone: "+201000000000", address: "Cairo, Egypt", city: "Cairo" } })).status()).toBe(403);
    expect((await page.request.post(`/api/guides?agencyId=${dbAgency.id}`, { headers: { origin: "http://localhost:3100" }, data: { name: `Unauthorized ${marker}`, bio: "This must not be allowed for a tourist.", yearsExperience: 1, languages: ["English"], cities: ["Cairo"], pricePerDay: 5, workingDays: [0] } })).status()).toBe(403);
    expect((await page.request.post("/api/tours", { headers: { origin: "http://localhost:3100" }, data: { agencyId: dbAgency.id, city: "Cairo", kind: "TOUR", name: `Unauthorized Tourist Tour ${marker}`, description: "A tourist cannot create an agency tour.", price: 10, duration: "1 day", durationDays: 1, currency: "USD" } })).status()).toBe(403);
    expect((await page.request.post("/api/agency/members", { headers: { origin: "http://localhost:3100" }, data: { agencyId: dbAgency.id, email: roleProbeEmail } })).status()).toBe(403);
    expect((await page.request.delete("/api/agency/members", { headers: { origin: "http://localhost:3100" }, data: { agencyId: dbAgency.id, userId: (await prisma.user.findUniqueOrThrow({ where: { email: roleProbeEmail }, select: { id: true } })).id } })).status()).toBe(403);
    expect((await page.request.post("/api/documents", { headers: { origin: "http://localhost:3100" }, multipart: { agencyId: dbAgency.id, type: "OTHER", file: { name: "denied.pdf", mimeType: "application/pdf", buffer: Buffer.from("%PDF-1.7\nDenied fixture\n%%EOF") } } })).status()).toBe(403);
    expect((await page.request.get("/api/admin")).status()).toBe(403);
    expect((await page.request.patch(`/api/admin/guides/${dbGuide.id}`, { headers: { origin: "http://localhost:3100" }, data: { status: "APPROVED" } })).status()).toBe(403);
    expect((await page.request.put(`/api/guides/${dbGuide.id}/availability`, { headers: { origin: "http://localhost:3100" }, data: { workingDays: [0], blockedDates: [] } })).status()).toBe(403);
    expect((await ownerPage.request.get("/api/admin")).status()).toBe(403);
    expect((await ownerPage.request.patch(`/api/admin/guides/${dbGuide.id}`, { headers: { origin: "http://localhost:3100" }, data: { status: "APPROVED" } })).status()).toBe(403);
    expect((await ownerPage.request.patch(`/api/admin/users/${(await prisma.user.findUniqueOrThrow({ where: { email: ownerEmail }, select: { id: true } })).id}`, { headers: { origin: "http://localhost:3100" }, data: { status: "SUPER_ADMIN" } })).status()).toBe(403);

    const adminPage = await browser.newPage(); await watchErrors(adminPage);
    await adminPage.goto("/login");
    await adminPage.getByLabel("Email address").fill(process.env.SEED_ADMIN_EMAIL || "admin@egypttour.local");
    await adminPage.getByLabel("Password", { exact: true }).fill(process.env.SEED_ADMIN_PASSWORD || "ChangeMe-Admin-123");
    await adminPage.getByRole("button", { name: "Log in" }).click();
    await expect(adminPage).toHaveURL(/\/dashboard$/);
    expect((await adminPage.request.get(`/api/agency?agencyId=${dbAgency.id}`)).status()).toBe(200);
    expect((await adminPage.request.patch("/api/agency", { headers: { origin: "http://localhost:3100" }, data: { agencyId: dbAgency.id, name: agencyName, description: "Super Admin reviewed this test agency.", phone: "+201000000000", address: "Cairo, Egypt", city: "Cairo" } })).status()).toBe(200);
    const adminCreatedGuide = await adminPage.request.post(`/api/guides?agencyId=${dbAgency.id}`, { headers: { origin: "http://localhost:3100" }, data: { name: `E2E Admin Guide ${marker}`, bio: "A guide created through the permitted platform administration route.", yearsExperience: 3, languages: ["English"], cities: ["Cairo"], pricePerDay: 25, workingDays: [0, 1, 2, 3, 4, 5, 6], currency: "USD" } });
    expect(adminCreatedGuide.status()).toBe(201);
    const adminGuideId = (await adminCreatedGuide.json()).guide.id as string;
    expect((await adminPage.request.patch(`/api/guides/${adminGuideId}`, { headers: { origin: "http://localhost:3100" }, data: { name: `E2E Admin Guide ${marker}`, bio: "Updated by platform administration with an approved guide payload.", yearsExperience: 4, languages: ["English"], cities: ["Cairo"], pricePerDay: 25, currency: "USD" } })).status()).toBe(200);
    expect((await adminPage.request.put(`/api/guides/${adminGuideId}/availability`, { headers: { origin: "http://localhost:3100" }, data: { workingDays: [0, 1, 2, 3, 4, 5, 6], blockedDates: [] } })).status()).toBe(200);
    const adminCreatedTour = await adminPage.request.post("/api/tours", { headers: { origin: "http://localhost:3100" }, data: { agencyId: dbAgency.id, city: "Cairo", kind: "TOUR", name: `E2E Admin Tour ${marker}`, description: "A tour created through platform administration.", price: 25, duration: "1 day", durationDays: 1, currency: "USD" } });
    expect(adminCreatedTour.status()).toBe(201);
    const adminTourId = (await adminCreatedTour.json()).tour.id as string;
    expect((await adminPage.request.patch(`/api/tours/${adminTourId}`, { headers: { origin: "http://localhost:3100" }, data: { name: `E2E Admin Tour ${marker}`, description: "Updated through platform administration.", city: "Cairo", kind: "TOUR", price: 25, duration: "1 day", durationDays: 1, isActive: true, currency: "USD" } })).status()).toBe(200);
    const agencyRow = adminPage.getByRole("row").filter({ hasText: agencyName }).first();
    await agencyRow.getByRole("button", { name: "Approve" }).click();
    const guideRow = adminPage.getByRole("row").filter({ hasText: guideName });
    await guideRow.getByRole("button", { name: "Approve" }).click();
    await expect.poll(async () => (await prisma.agency.findUnique({ where: { id: dbAgency.id } }))?.status).toBe("APPROVED");
    await expect.poll(async () => (await prisma.guideProfile.findUnique({ where: { id: dbGuide.id } }))?.status).toBe("APPROVED");
    console.info("[E2E checkpoint] admin approval complete");
    await adminPage.screenshot({ path: "test-results/admin-approved.png", fullPage: true });
    expect((await page.request.post("/api/favorites", { headers: { origin: "http://localhost:3100" }, data: { guideId: dbGuide.id } })).status()).toBe(200);
    expect((await (await page.request.get("/api/favorites")).json()).favorites.some((favorite: { guide: { id: string } }) => favorite.guide.id === dbGuide.id)).toBe(true);
    expect((await (await ownerPage.request.get("/api/favorites")).json()).favorites).toHaveLength(0);
    expect((await page.request.delete("/api/favorites", { headers: { origin: "http://localhost:3100" }, data: { guideId: dbGuide.id } })).status()).toBe(200);

    const verifiedTourist = await prisma.user.findUniqueOrThrow({ where: { email: touristEmail }, select: { emailVerifiedAt: true } });
    await prisma.user.update({ where: { email: touristEmail }, data: { emailVerifiedAt: null } });
    const unverifiedBooking = await page.request.post("/api/bookings", { headers: { origin: "http://localhost:3100" }, data: { guideId: dbGuide.id, startDate: "2031-03-10", endDate: "2031-03-10", groupSize: 1 } });
    expect(unverifiedBooking.status()).toBe(400);
    expect((await unverifiedBooking.json()).error).toContain("Verify your email");
    expect((await page.request.post("/api/suggestions", { headers: { origin: "http://localhost:3100" }, data: { city: "Cairo & Giza", language: "English", startDate: "2031-03-11", endDate: "2031-03-11", groupSize: 1, interests: "Unverified request must fail" } })).status()).toBe(400);
    await prisma.user.update({ where: { email: touristEmail }, data: { emailVerifiedAt: verifiedTourist.emailVerifiedAt } });

    const dbAgencyB = await prisma.agency.create({ data: { name: `E2E Agency B ${marker}`, slug: `e2e-b-${marker}`, email: ownerBEmail, phone: "+201000000001", address: "Alexandria, Egypt", city: "Alexandria", licenseNumber: `E2E-B-${marker}`, status: "APPROVED", description: "Second tenant for access tests." } });
    const ownerB = await prisma.user.create({ data: { name: "E2E Owner B", email: ownerBEmail, emailVerifiedAt: new Date(), passwordHash: await bcrypt.hash(ownerBPassword, 5) } });
    const staffA = await prisma.user.create({ data: { name: "E2E Staff A", email: staffAEmail, emailVerifiedAt: new Date(), passwordHash: await bcrypt.hash(staffAPassword, 5) } });
    const ownerAUser = await prisma.user.findFirstOrThrow({ where: { email: ownerEmail }, select: { id: true } });
    await prisma.agencyMember.create({ data: { userId: ownerB.id, agencyId: dbAgencyB.id, role: "OWNER" } });
    await prisma.agencyMember.create({ data: { userId: ownerAUser.id, agencyId: dbAgencyB.id, role: "STAFF" } });
    const addStaffWithEscalatedRole = await ownerPage.request.post("/api/agency/members", { headers: { origin: "http://localhost:3100" }, data: { agencyId: dbAgency.id, email: staffAEmail, role: "OWNER" } });
    expect(addStaffWithEscalatedRole.status()).toBe(201);
    expect((await addStaffWithEscalatedRole.json()).member.role).toBe("STAFF");
    expect((await ownerPage.request.delete("/api/agency/members", { headers: { origin: "http://localhost:3100" }, data: { agencyId: dbAgency.id, userId: staffA.id } })).status()).toBe(200);
    expect((await ownerPage.request.post("/api/agency/members", { headers: { origin: "http://localhost:3100" }, data: { agencyId: dbAgency.id, email: staffAEmail } })).status()).toBe(201);

    await ownerPage.goto("/dashboard");
    await ownerPage.getByRole("button", { name: "Agency workspace" }).click();
    await ownerPage.getByLabel("Provider workspace").selectOption(dbAgencyB.id);
    await expect(ownerPage.getByRole("heading", { name: `E2E Agency B ${marker}` })).toBeVisible();
    const staffOwnerOnly = await ownerPage.request.patch("/api/agency", { headers: { origin: "http://localhost:3100" }, data: { agencyId: dbAgencyB.id, name: `E2E Agency B ${marker}`, description: "Second tenant for access tests.", phone: "+201000000001", address: "Alexandria, Egypt", city: "Alexandria" } });
    expect(staffOwnerOnly.status()).toBe(403);
    const staffAddMember = await ownerPage.request.post("/api/agency/members", { headers: { origin: "http://localhost:3100" }, data: { agencyId: dbAgencyB.id, email: ownerEmail } });
    expect(staffAddMember.status()).toBe(403);
    const staffCreateGuide = await ownerPage.request.post(`/api/guides?agencyId=${dbAgencyB.id}`, { headers: { origin: "http://localhost:3100" }, data: { name: `E2E Staff Guide ${marker}`, bio: "Guide created by authorized agency staff.", yearsExperience: 4, languages: ["English"], cities: ["Alexandria"], pricePerDay: 60, workingDays: [0, 1, 2, 3, 4, 5, 6] } });
    expect(staffCreateGuide.status()).toBe(201);
    const staffGuideId = (await staffCreateGuide.json()).guide.id as string;
    const staffAvailability = await ownerPage.request.put(`/api/guides/${staffGuideId}/availability`, { headers: { origin: "http://localhost:3100" }, data: { workingDays: [0, 1, 2, 3, 4, 5, 6], blockedDates: [] } });
    expect(staffAvailability.status()).toBe(200);
    expect((await ownerPage.request.patch(`/api/guides/${staffGuideId}`, { headers: { origin: "http://localhost:3100" }, data: { name: `E2E Staff Guide ${marker}`, bio: "Updated by authorized agency staff.", yearsExperience: 5, languages: ["English", "Arabic"], cities: ["Alexandria"], pricePerDay: 65, currency: "USD" } })).status()).toBe(200);
    const staffCreateTour = await ownerPage.request.post("/api/tours", { headers: { origin: "http://localhost:3100" }, data: { agencyId: dbAgencyB.id, city: "Alexandria", kind: "TOUR", name: `E2E Staff Tour ${marker}`, description: "An agency staff created Alexandria tour.", price: 35, duration: "1 day", durationDays: 1, currency: "USD" } });
    expect(staffCreateTour.status()).toBe(201);
    const staffTourId = (await staffCreateTour.json()).tour.id as string;
    expect((await ownerPage.request.patch(`/api/tours/${staffTourId}`, { headers: { origin: "http://localhost:3100" }, data: { name: `E2E Staff Tour ${marker}`, description: "Updated by authorized agency staff in Alexandria.", city: "Alexandria", kind: "TOUR", price: 35, duration: "1 day", durationDays: 1, isActive: true, currency: "USD" } })).status()).toBe(200);
    expect((await ownerPage.request.delete(`/api/agency?agencyId=${dbAgencyB.id}`, { headers: { origin: "http://localhost:3100" } })).status()).toBe(405);
    expect((await ownerPage.request.get("/api/admin")).status()).toBe(403);
    expect((await ownerPage.request.patch(`/api/admin/guides/${staffGuideId}`, { headers: { origin: "http://localhost:3100" }, data: { status: "APPROVED" } })).status()).toBe(403);
    await ownerPage.getByRole("button", { name: "Tourist area" }).click();
    await expect(ownerPage.getByRole("heading", { name: "Your bookings" })).toBeVisible();
    const ownerPersonalBookings = await ownerPage.request.get("/api/bookings?scope=personal");
    expect(ownerPersonalBookings.status()).toBe(200);
    expect((await ownerPersonalBookings.json()).bookings.every((booking: { tourist: { id: string } }) => booking.tourist.id === ownerAUser.id)).toBe(true);
    await ownerPage.getByRole("button", { name: "Agency workspace" }).click();
    await ownerPage.getByLabel("Provider workspace").selectOption(dbAgencyB.id);

    expect((await adminPage.request.patch(`/api/admin/guides/${staffGuideId}`, { headers: { origin: "http://localhost:3100" }, data: { status: "APPROVED" } })).status()).toBe(200);
    expect((await adminPage.request.post("/api/agency/members", { headers: { origin: "http://localhost:3100" }, data: { agencyId: dbAgencyB.id, email: roleProbeEmail } })).status()).toBe(403);
    const staffAgencyBooking = await page.request.post("/api/bookings", { headers: { origin: "http://localhost:3100" }, data: { guideId: staffGuideId, tourId: staffTourId, startDate: "2031-07-20", endDate: "2031-07-20", groupSize: 3 } });
    expect(staffAgencyBooking.status(), await staffAgencyBooking.text()).toBe(201);
    const staffBookingId = (await staffAgencyBooking.json()).booking.id as string;
    const staffBookingCreatedAudit = await prisma.auditLog.findMany({ where: { action: "BOOKING_CREATED", entityType: "Booking", entityId: staffBookingId } });
    expect(staffBookingCreatedAudit).toHaveLength(1);
    expect(staffBookingCreatedAudit[0]).toMatchObject({ actorUserId: touristId, agencyId: dbAgencyB.id });
    expect(staffBookingCreatedAudit[0]?.metadata).toMatchObject({ guideId: staffGuideId, tourId: staffTourId, source: "DIRECT" });
    const staffConfirmation = await ownerPage.request.patch(`/api/bookings/${staffBookingId}`, { headers: { origin: "http://localhost:3100" }, data: { action: "confirm", finalPrice: 95 } });
    expect(staffConfirmation.status(), await staffConfirmation.text()).toBe(200);
    expect((await prisma.booking.findUniqueOrThrow({ where: { id: staffBookingId } })).status).toBe("CONFIRMED");
    expect((await adminPage.request.patch(`/api/admin/guides/${staffGuideId}`, { headers: { origin: "http://localhost:3100" }, data: { status: "SUSPENDED", reason: "E2E Admin guide suspension" } })).status()).toBe(200);
    expect((await prisma.guideProfile.findUniqueOrThrow({ where: { id: staffGuideId }, select: { status: true } })).status).toBe("SUSPENDED");
    expect((await adminPage.request.patch(`/api/admin/guides/${staffGuideId}`, { headers: { origin: "http://localhost:3100" }, data: { status: "APPROVED" } })).status()).toBe(200);

    const pdf = () => new File(["%PDF-1.7\nE2E private fixture\n%%EOF"], "private-license.pdf", { type: "application/pdf" });
    const storedA = await savePrivateFile(pdf()); privateFileKeys.push(storedA.key);
    const storedB = await savePrivateFile(pdf()); privateFileKeys.push(storedB.key);
    const documentA = await prisma.agencyDocument.create({ data: { agencyId: dbAgency.id, type: "LICENSE", storageKey: storedA.key, fileName: storedA.fileName, mimeType: storedA.mimeType, sizeBytes: storedA.sizeBytes } });
    const documentB = await prisma.agencyDocument.create({ data: { agencyId: dbAgencyB.id, type: "LICENSE", storageKey: storedB.key, fileName: storedB.fileName, mimeType: storedB.mimeType, sizeBytes: storedB.sizeBytes } });
    const adminUploadedDocument = await adminPage.request.post("/api/documents", { headers: { origin: "http://localhost:3100" }, multipart: { agencyId: dbAgencyB.id, type: "OTHER", file: { name: "admin-upload.pdf", mimeType: "application/pdf", buffer: Buffer.from("%PDF-1.7\nSuper Admin upload fixture\n%%EOF") } } });
    expect(adminUploadedDocument.status()).toBe(201);
    const adminUploadedBody = await adminUploadedDocument.json();
    expect(adminUploadedBody.document.storageKey).toBeUndefined();
    const adminUploadedRecord = await prisma.agencyDocument.findUniqueOrThrow({ where: { id: adminUploadedBody.document.id }, select: { storageKey: true } });
    privateFileKeys.push(adminUploadedRecord.storageKey);
    const uploaded = await ownerPage.request.post("/api/documents", { headers: { origin: "http://localhost:3100" }, multipart: { agencyId: dbAgency.id, type: "OTHER", file: { name: "route-upload.pdf", mimeType: "application/pdf", buffer: Buffer.from("%PDF-1.7\nAPI upload fixture\n%%EOF") } } });
    expect(uploaded.status()).toBe(201);
    const uploadedBody = await uploaded.json();
    expect(uploadedBody.document.storageKey).toBeUndefined();
    const uploadedRecord = await prisma.agencyDocument.findUniqueOrThrow({ where: { id: uploadedBody.document.id }, select: { storageKey: true } });
    privateFileKeys.push(uploadedRecord.storageKey);
    expect((await ownerPage.request.get(`/api/documents/${uploadedBody.document.id}`)).status()).toBe(200);
    const anonDocPage = await browser.newPage();
    expect((await anonDocPage.request.get(`/api/documents/${documentA.id}`)).status()).toBe(401);
    await anonDocPage.close();
    expect((await page.request.get(`/api/documents/${documentA.id}`)).status()).toBe(403);
    expect((await ownerPage.request.get(`/api/documents/${documentA.id}`)).status()).toBe(200);
    expect((await ownerPage.request.get(`/api/documents/${documentB.id}`)).status()).toBe(200); // Owner A is Staff B.
    const ownerBPage = await browser.newPage(); await watchErrors(ownerBPage);
    const ownerBLogin = await ownerBPage.request.post("/api/auth/login", { headers: { origin: "http://localhost:3100" }, data: { email: ownerBEmail, password: ownerBPassword } });
    expect(ownerBLogin.status()).toBe(200);
    expect((await ownerBPage.request.get(`/api/documents/${documentB.id}`)).status()).toBe(200);
    const crossTenantDoc = await ownerBPage.request.get(`/api/documents/${documentA.id}`);
    expect(crossTenantDoc.status()).toBe(403);
    expect((await adminPage.request.get(`/api/documents/${documentA.id}`)).status()).toBe(200);
    expect((await adminPage.request.get(`/api/documents/${documentB.id}`)).status()).toBe(200);
    expect((await ownerBPage.request.post("/api/documents", { headers: { origin: "http://localhost:3100" }, multipart: { agencyId: dbAgency.id, type: "OTHER", file: { name: "cross-tenant.pdf", mimeType: "application/pdf", buffer: Buffer.from("%PDF-1.7\nCross tenant denial fixture\n%%EOF") } } })).status()).toBe(403);
    expect((await ownerBPage.request.post(`/api/guides?agencyId=${dbAgency.id}`, { headers: { origin: "http://localhost:3100" }, data: { name: `Cross Tenant Owner Guide ${marker}`, bio: "An owner cannot create in another agency.", yearsExperience: 1, languages: ["English"], cities: ["Cairo"], pricePerDay: 1, workingDays: [0] } })).status()).toBe(403);
    expect((await ownerBPage.request.post("/api/tours", { headers: { origin: "http://localhost:3100" }, data: { agencyId: dbAgency.id, city: "Cairo", kind: "TOUR", name: `Cross Tenant Owner Tour ${marker}`, description: "An owner cannot create in another agency.", price: 1, duration: "1 day", durationDays: 1, currency: "USD" } })).status()).toBe(403);
    expect((await adminPage.request.patch(`/api/admin/agencies/${dbAgencyB.id}`, { headers: { origin: "http://localhost:3100" }, data: { status: "REJECTED", reason: "E2E Super Admin agency rejection" } })).status()).toBe(200);
    expect((await prisma.agency.findUniqueOrThrow({ where: { id: dbAgencyB.id }, select: { status: true } })).status).toBe("REJECTED");
    expect((await adminPage.request.patch(`/api/admin/agencies/${dbAgencyB.id}`, { headers: { origin: "http://localhost:3100" }, data: { status: "APPROVED" } })).status()).toBe(200);
    const adminOverview = await adminPage.request.get("/api/admin");
    expect(adminOverview.status()).toBe(200);
    expect((await adminOverview.json()).logs.length).toBeGreaterThan(0);
    const invalidDocumentId = await ownerBPage.request.get("/api/documents/guessed-document-id");
    expect(invalidDocumentId.status()).toBe(403);

    const agencyARead = await ownerBPage.request.get(`/api/agency?agencyId=${dbAgency.id}`);
    expect(agencyARead.status()).toBe(403);
    const agencyAEdit = await ownerBPage.request.patch("/api/agency", { headers: { origin: "http://localhost:3100" }, data: { agencyId: dbAgency.id, name: agencyName, phone: "+201000000000", address: "Cairo, Egypt", city: "Cairo" } });
    expect(agencyAEdit.status()).toBe(403);
    const guideAEdit = await ownerBPage.request.patch(`/api/guides/${dbGuide.id}`, { headers: { origin: "http://localhost:3100" }, data: { name: guideName, bio: "Attempted cross-tenant guide edit.", yearsExperience: 8, languages: ["English", "Arabic"], cities: ["Cairo & Giza"], pricePerDay: 100, currency: "USD" } });
    expect(guideAEdit.status()).toBe(403);
    expect((await ownerBPage.request.put(`/api/guides/${dbGuide.id}/availability`, { headers: { origin: "http://localhost:3100" }, data: { workingDays: [0], blockedDates: [] } })).status()).toBe(403);
    const tourAEdit = await ownerBPage.request.patch(`/api/tours/${dbTour.id}`, { headers: { origin: "http://localhost:3100" }, data: { name: tourName, description: "Attempted cross-tenant tour edit.", city: "Cairo & Giza", kind: "TOUR", price: 75, duration: "1 day", durationDays: 1, isActive: true, currency: "USD" } });
    expect(tourAEdit.status()).toBe(403);
    expect((await ownerBPage.request.get(`/api/bookings?agencyId=${dbAgency.id}`)).status()).toBe(403);
    expect((await ownerBPage.request.post("/api/agency/members", { headers: { origin: "http://localhost:3100" }, data: { agencyId: dbAgency.id, email: ownerBEmail } })).status()).toBe(403);
    expect((await ownerBPage.request.delete("/api/agency/members", { headers: { origin: "http://localhost:3100" }, data: { agencyId: dbAgency.id, userId: staffA.id } })).status()).toBe(403);
    expect((await ownerBPage.request.delete(`/api/guides/${dbGuide.id}`, { headers: { origin: "http://localhost:3100" } })).status()).toBe(405);
    expect((await ownerBPage.request.delete(`/api/tours/${dbTour.id}`, { headers: { origin: "http://localhost:3100" } })).status()).toBe(405);
    expect((await ownerBPage.request.delete(`/api/agency?agencyId=${dbAgency.id}`, { headers: { origin: "http://localhost:3100" } })).status()).toBe(405);
    expect((await ownerBPage.request.delete(`/api/documents/${documentA.id}`, { headers: { origin: "http://localhost:3100" } })).status()).toBe(405);

    const staffAContext = await browser.newPage();
    expect((await staffAContext.request.post("/api/auth/login", { headers: { origin: "http://localhost:3100" }, data: { email: staffAEmail, password: staffAPassword } })).status()).toBe(200);
    expect((await staffAContext.request.get(`/api/documents/${documentA.id}`)).status()).toBe(200);
    expect((await staffAContext.request.get(`/api/documents/${documentB.id}`)).status()).toBe(403);
    expect((await staffAContext.request.get(`/api/agency?agencyId=${dbAgencyB.id}`)).status()).toBe(403);
    expect((await staffAContext.request.put(`/api/guides/${staffGuideId}/availability`, { headers: { origin: "http://localhost:3100" }, data: { workingDays: [0], blockedDates: [] } })).status()).toBe(403);
    expect((await staffAContext.request.post(`/api/guides?agencyId=${dbAgencyB.id}`, { headers: { origin: "http://localhost:3100" }, data: { name: `Cross Tenant Staff Guide ${marker}`, bio: "Must not be created in an unassigned tenant.", yearsExperience: 1, languages: ["English"], cities: ["Alexandria"], pricePerDay: 1, workingDays: [0] } })).status()).toBe(403);
    expect((await staffAContext.request.post("/api/tours", { headers: { origin: "http://localhost:3100" }, data: { agencyId: dbAgencyB.id, city: "Alexandria", kind: "TOUR", name: `Cross Tenant Staff Tour ${marker}`, description: "Must not be created in an unassigned tenant.", price: 1, duration: "1 day", durationDays: 1, currency: "USD" } })).status()).toBe(403);
    expect((await staffAContext.request.get("/api/admin")).status()).toBe(403);
    await staffAContext.close();

    const secondGuide = await prisma.guideProfile.create({ data: {
      agencyId: dbAgency.id, name: `E2E Alternate Guide ${marker}`, bio: "A second guide for HTTP suggestion race testing.", yearsExperience: 6,
      languages: ["English"], cities: ["Cairo & Giza"], pricePerDay: 90, status: "APPROVED",
      workingDays: { create: [0, 1, 2, 3, 4, 5, 6].map((weekday) => ({ weekday })) },
    } });
    const suggestionsResponse = await page.request.post("/api/suggestions", { headers: { origin: "http://localhost:3100" }, data: { city: "Cairo & Giza", language: "English", startDate: "2031-08-10", endDate: "2031-08-10", groupSize: 2, interests: "API permission matrix verification" } });
    expect(suggestionsResponse.status()).toBe(201);
    expect((await suggestionsResponse.json()).request.status).toBe("SUGGESTED");
    for (let attempt = 0; attempt < 3; attempt += 1) {
      const startDate = `2031-06-${String(14 + attempt * 4).padStart(2, "0")}`;
      const endDate = `2031-06-${String(15 + attempt * 4).padStart(2, "0")}`;
      const request = await prisma.guideRequest.create({ data: { touristId, city: "Cairo & Giza", language: "English", startDate: new Date(`${startDate}T00:00:00Z`), endDate: new Date(`${endDate}T00:00:00Z`), groupSize: 2, interests: "E2E atomic suggestion selection", status: "SUGGESTED" } });
      const firstSuggestion = await prisma.guideSuggestion.create({ data: { requestId: request.id, guideId: dbGuide.id } });
      const secondSuggestion = await prisma.guideSuggestion.create({ data: { requestId: request.id, guideId: secondGuide.id } });
      expect((await ownerBPage.request.post(`/api/suggestions/${firstSuggestion.id}/choose`, { headers: { origin: "http://localhost:3100" }, data: {} })).status()).toBe(404);
      const race = await Promise.all([firstSuggestion, secondSuggestion].map((suggestion) => page.request.post(`/api/suggestions/${suggestion.id}/choose`, { headers: { origin: "http://localhost:3100" }, data: {} })));
      expect(race.map((response) => response.status()).sort()).toEqual([201, 409]);
      const chosenRequest = await prisma.guideRequest.findUniqueOrThrow({ where: { id: request.id }, include: { suggestions: { include: { booking: true } } } });
      expect(chosenRequest.status).toBe("CHOSEN");
      expect(chosenRequest.suggestions.filter((suggestion) => suggestion.chosen)).toHaveLength(1);
      expect(chosenRequest.suggestions.filter((suggestion) => suggestion.booking)).toHaveLength(1);
      expect(await prisma.booking.count({ where: { guideSuggestionId: { in: [firstSuggestion.id, secondSuggestion.id] } } })).toBe(1);
      expect(chosenRequest.suggestions.find((suggestion) => suggestion.booking)?.id).toBe(chosenRequest.suggestions.find((suggestion) => suggestion.chosen)?.id);
      expect(await prisma.auditLog.count({ where: { action: "GUIDE_SUGGESTION_SELECTED", entityId: request.id } })).toBe(1);
      const selectedBooking = chosenRequest.suggestions.find((suggestion) => suggestion.booking)!.booking!;
      const suggestionBookingAudits = await prisma.auditLog.findMany({ where: { action: "BOOKING_CREATED", entityType: "Booking", entityId: selectedBooking.id } });
      expect(suggestionBookingAudits).toHaveLength(1);
      expect(suggestionBookingAudits[0]).toMatchObject({ actorUserId: touristId, agencyId: dbAgency.id });
      expect(suggestionBookingAudits[0]?.metadata).toMatchObject({ guideId: selectedBooking.guideId, source: "GUIDE_SUGGESTION" });
      expect((await ownerBPage.request.patch(`/api/bookings/${selectedBooking.id}`, { headers: { origin: "http://localhost:3100" }, data: { action: "reject", reason: "Unauthorized cross-tenant attempt" } })).status()).toBe(403);
      expect((await ownerBPage.request.delete(`/api/bookings/${selectedBooking.id}`, { headers: { origin: "http://localhost:3100" } })).status()).toBe(405);
    }
    expect((await (await page.request.get("/api/suggestions")).json()).requests).toHaveLength(4);
    expect((await (await ownerBPage.request.get("/api/suggestions")).json()).requests).toHaveLength(0);
    console.info("[E2E checkpoint] tenant isolation and custom-trip suggestion checks complete");

    await page.goto("/guides");
    await expect(page.getByRole("link", { name: new RegExp(guideName) })).toBeVisible();
    await page.getByRole("link", { name: new RegExp(guideName) }).click();
    await expect(page.getByRole("heading", { name: guideName })).toBeVisible();
    await expect(page.locator("option").filter({ hasText: tourName })).toHaveCount(1);
    await page.goto("/tours");
    await expect(page.getByRole("link", { name: new RegExp(tourName) })).toBeVisible();
    await page.getByRole("link", { name: new RegExp(tourName) }).click();
    await expect(page.getByRole("heading", { name: tourName })).toBeVisible();
    const touristBookingLogin = await page.request.post("/api/auth/login", {
      headers: { origin: "http://localhost:3100" },
      data: { email: touristEmail, password: touristPassword },
    });
    expect(touristBookingLogin.status(), await touristBookingLogin.text()).toBe(200);
    const touristBookingIdentity = await (await page.request.get("/api/auth/me")).json();
    expect(touristBookingIdentity.user?.email).toBe(touristEmail);
    await page.goto(`/guides/${dbGuide.id}`);
    await expect(page.getByRole("heading", { name: guideName })).toBeVisible();
    const bookingForm = page.locator("#request-booking form");
    await bookingForm.getByLabel("Start date").fill("2031-04-10");
    await bookingForm.getByLabel("End date").fill("2031-04-11");
    await bookingForm.getByLabel("Group size").fill("2");
    await bookingForm.getByLabel("Optional journey").selectOption({ label: `${tourName} · $75.00` });
    await bookingForm.getByRole("button", { name: /Send booking request/ }).click();
    await expect(bookingForm.getByText(/Request sent\. Estimated total: \$275\.00 USD\./)).toBeVisible();
    const directTourBooking = await prisma.booking.findFirstOrThrow({ where: { touristId, guideId: dbGuide.id, tourId: dbTour.id }, orderBy: { createdAt: "desc" } });
    const directTourAudits = await prisma.auditLog.findMany({ where: { action: "BOOKING_CREATED", entityType: "Booking", entityId: directTourBooking.id } });
    expect(directTourAudits).toHaveLength(1);
    expect(directTourAudits[0]?.metadata).toMatchObject({ guideId: dbGuide.id, tourId: dbTour.id, source: "DIRECT", estimatedPrice: "275" });
    await page.goto("/dashboard");
    await expect(page.getByRole("heading", { name: "Your bookings" })).toBeVisible();
    const touristBookingRow = page.getByRole("row").filter({ hasText: tourName });
    await expect(touristBookingRow.getByText(/PENDING[ _]AGENCY/)).toBeVisible();
    expect((await page.request.patch(`/api/bookings/${(await prisma.booking.findFirstOrThrow({ where: { touristId, guideId: dbGuide.id, status: "PENDING_AGENCY" }, orderBy: { createdAt: "desc" }, select: { id: true } })).id}`, { headers: { origin: "http://localhost:3100" }, data: { action: "confirm", finalPrice: 275 } })).status()).toBe(403);
    const personalBookings = await page.request.get("/api/bookings");
    expect(personalBookings.status()).toBe(200);
    expect((await personalBookings.json()).bookings.every((booking: { tourist: { id: string } }) => booking.tourist.id === touristId)).toBe(true);
    const foreignTouristId = (await prisma.user.findUniqueOrThrow({ where: { email: roleProbeEmail }, select: { id: true } })).id;
    const foreignBooking = await prisma.booking.create({ data: { touristId: foreignTouristId, guideId: secondGuide.id, agencyId: dbAgency.id, tourLabel: `Foreign Tourist ${marker}`, startDate: new Date("2031-12-01T00:00:00Z"), endDate: new Date("2031-12-01T00:00:00Z"), groupSize: 1, currency: "USD", guidePrice: 90, tourPrice: 0, estimatedPrice: 90, status: "PENDING_AGENCY" } });
    const personalBookingsAfterForeignInsert = await page.request.get("/api/bookings");
    expect((await personalBookingsAfterForeignInsert.json()).bookings.some((booking: { id: string }) => booking.id === foreignBooking.id)).toBe(false);
    await page.screenshot({ path: "test-results/booking-pending.png", fullPage: true });

    const commissionRuleResponse = await adminPage.request.post("/api/admin/commissions", {
      headers: { origin: "http://localhost:3100" },
      data: {
        name: `E2E tour commission ${marker}`,
        serviceType: "TOUR",
        providerType: "AGENCY",
        ratePercent: 10,
        earningTrigger: "ON_COMPLETION",
        isActive: true,
      },
    });
    const commissionRulePayload = await commissionRuleResponse.json();
    expect(commissionRuleResponse.status(), JSON.stringify(commissionRulePayload)).toBe(201);
    const commissionRule = commissionRulePayload.rule as { id: string; rateBps: number; isActive: boolean };
    expect(commissionRule).toMatchObject({ rateBps: 1_000, isActive: true });

    await ownerPage.goto("/dashboard");
    await ownerPage.getByRole("button", { name: "Agency workspace" }).click();
    await ownerPage.getByLabel("Provider workspace").selectOption(dbAgency.id);
    await expect(ownerPage.getByRole("heading", { name: "Incoming booking requests" })).toBeVisible();
    const agencyBookingRow = ownerPage.getByRole("row").filter({ hasText: tourName });
    await agencyBookingRow.getByText("Review request").click();
    await agencyBookingRow.getByRole("button", { name: "Confirm booking" }).click();
    await expect(ownerPage.getByText("CONFIRMED")).toBeVisible();
    await expect.poll(async () => (await prisma.booking.findFirst({ where: { tourist: { email: touristEmail }, guideId: dbGuide.id }, orderBy: { createdAt: "desc" } }))?.status).toBe("CONFIRMED");
    console.info("[E2E checkpoint] agency confirmed tourist booking");

    await page.goto("/dashboard");
    const refreshedTouristBookingRow = page.getByRole("row").filter({ hasText: tourName });
    await expect(refreshedTouristBookingRow.getByText("CONFIRMED")).toBeVisible();
    await page.reload(); await expect(refreshedTouristBookingRow.getByText("CONFIRMED")).toBeVisible();
    await expect(refreshedTouristBookingRow.getByText("final $275.00")).toBeVisible();

    const supervisedBooking = await prisma.booking.findFirstOrThrow({ where: { touristId, guideId: dbGuide.id, status: "CONFIRMED" }, select: { id: true } });
    const commissionEntry = await prisma.commissionEntry.findUniqueOrThrow({ where: { bookingId: supervisedBooking.id } });
    expect(commissionEntry).toMatchObject({
      ruleId: commissionRule.id,
      ruleNameSnapshot: `E2E tour commission ${marker}`,
      serviceType: "TOUR",
      providerType: "AGENCY",
      commissionRateBps: 1_000,
      earningTrigger: "ON_COMPLETION",
      status: "PENDING",
    });
    expect(commissionEntry.grossAmount.toFixed(2)).toBe("275.00");
    expect(commissionEntry.commissionAmount.toFixed(2)).toBe("27.50");
    expect(commissionEntry.providerNetAmount.toFixed(2)).toBe("247.50");
    const finalAdminOverview = await adminPage.request.get("/api/admin");
    expect(finalAdminOverview.status()).toBe(200);
    expect((await finalAdminOverview.json()).bookings.some((booking: { id: string }) => booking.id === supervisedBooking.id)).toBe(true);
    expect((await adminPage.request.patch(`/api/bookings/${supervisedBooking.id}`, { headers: { origin: "http://localhost:3100" }, data: { action: "cancel", reason: "E2E Super Admin intervention" } })).status()).toBe(200);
    await expect.poll(async () => (await prisma.booking.findUnique({ where: { id: supervisedBooking.id } }))?.status).toBe("CANCELLED");
    expect((await prisma.commissionEntry.findUniqueOrThrow({ where: { bookingId: supervisedBooking.id } })).status).toBe("VOID");

    await page.goto(`/guides/${dbGuide.id}`);
    await expect(page.getByRole("heading", { name: guideName })).toBeVisible();
    const cancelForm = page.locator("#request-booking form");
    await cancelForm.getByLabel("Start date").fill("2031-05-10");
    await cancelForm.getByLabel("End date").fill("2031-05-11");
    await cancelForm.getByLabel("Group size").fill("1");
    await cancelForm.getByLabel("Optional journey").selectOption("");
    await cancelForm.getByRole("button", { name: /Send booking request/ }).click();
    await expect(cancelForm.getByText(/Request sent\./)).toBeVisible();
    await page.goto("/dashboard");
    const pendingRow = page.getByRole("row").filter({ hasText: "10 May 2031" });
    await pendingRow.getByRole("button", { name: "Cancel" }).click();
    await expect(pendingRow.getByText("CANCELLED")).toBeVisible();
    console.info("[E2E checkpoint] tourist cancellation complete");
    await page.screenshot({ path: "test-results/booking-cancelled.png", fullPage: true });

    const touristRow = adminPage.getByRole("row").filter({ hasText: touristEmail });
    await touristRow.getByRole("button", { name: "Suspend" }).click();
    await expect.poll(async () => (await prisma.user.findUnique({ where: { email: touristEmail } }))?.isActive).toBe(false);
    const suspendedLogin = await page.request.post("/api/auth/login", { headers: { origin: "http://localhost:3100" }, data: { email: touristEmail, password: touristPassword } });
    expect(suspendedLogin.status()).toBe(401);
    expect((await adminPage.request.get("/api/admin")).status()).toBe(200);
    expect((await page.request.get("/api/bookings")).status()).toBe(401);
    await page.goto("/dashboard");
    await expect(page.getByRole("heading", { name: "Log in" })).toBeVisible();
    await touristRow.getByRole("button", { name: "Restore" }).click();
    await expect.poll(async () => (await prisma.user.findUnique({ where: { email: touristEmail } }))?.isActive).toBe(true);
    await page.goto("/dashboard");
    await expect(page.getByRole("heading", { name: /Welcome, E2E/ })).toBeVisible();
    console.info("[E2E checkpoint] user suspension and restoration complete");

    const apiSessionPage = await browser.newPage();
    const existingApiLogin = await apiSessionPage.request.post("/api/auth/login", { headers: { origin: "http://localhost:3100" }, data: { email: touristEmail, password: touristPassword } });
    expect(existingApiLogin.status()).toBe(200);
    expect((await apiSessionPage.request.get("/api/auth/me")).status()).toBe(200);
    const resetRequest = await page.request.post("/api/auth/password-reset", { headers: { origin: "http://localhost:3100" }, data: { email: touristEmail } });
    expect(resetRequest.status()).toBe(200);
    const resetCode = await takePasswordResetCode(touristEmail);
    const shortPassword = await page.request.post("/api/auth/password-reset", { headers: { origin: "http://localhost:3100" }, data: { email: touristEmail, code: resetCode, password: "short" } });
    expect(shortPassword.status()).toBe(400);
    const resetResponse = await page.request.post("/api/auth/password-reset", { headers: { origin: "http://localhost:3100" }, data: { email: touristEmail, code: resetCode, password: "E2E-Tourist-Password-Updated-123!" } });
    expect(resetResponse.status()).toBe(200);
    expect((await (await page.request.get("/api/auth/me")).json()).user).toBeNull();
    expect((await (await apiSessionPage.request.get("/api/auth/me")).json()).user).toBeNull();
    expect((await page.request.get("/api/bookings")).status()).toBe(401);
    expect((await apiSessionPage.request.get("/api/bookings")).status()).toBe(401);
    await apiSessionPage.close();
    await page.goto("/dashboard");
    await expect(page.getByRole("heading", { name: "Log in" })).toBeVisible();
    const relogin = await page.request.post("/api/auth/login", { headers: { origin: "http://localhost:3100" }, data: { email: touristEmail, password: "E2E-Tourist-Password-Updated-123!" } });
    expect(relogin.status()).toBe(200);
    expect((await (await page.request.get("/api/auth/me")).json()).user).not.toBeNull();
    console.info("[E2E checkpoint] API password reset and re-login complete");

    const verificationPage = await browser.newPage();
    await watchErrors(verificationPage);
    await verificationPage.goto("/register");
    await verificationPage.getByLabel("Full name").fill("E2E Verification UI Tourist");
    await verificationPage.getByLabel("Email address").fill(uiTouristEmail);
    await verificationPage.getByLabel("Password", { exact: true }).fill(uiTouristPassword);
    const uiRegistration = verificationPage.waitForResponse((response) => response.url().includes("/api/auth/register"), { timeout: 30_000 });
    await verificationPage.getByRole("button", { name: "Create account" }).click();
    expect((await uiRegistration).status()).toBe(201);
    await expect(verificationPage).toHaveURL((url) => url.pathname === "/verify" && url.searchParams.get("email") === uiTouristEmail);
    const uiVerificationCode = await takeVerificationCode(uiTouristEmail);
    await verificationPage.goto(`/verify?email=${encodeURIComponent(uiTouristEmail)}`);
    await verificationPage.getByLabel("Verification code").fill(uiVerificationCode);
    await verificationPage.getByRole("button", { name: "Verify email" }).click();
    await verificationPage.waitForURL((url) => url.pathname === "/dashboard");
    await expect.poll(async () => (await prisma.user.findUnique({ where: { email: uiTouristEmail }, select: { emailVerifiedAt: true } }))?.emailVerifiedAt).not.toBeNull();
    const reusedVerificationCode = await verificationPage.request.post("/api/auth/verify", {
      headers: { origin: "http://localhost:3100" },
      data: { email: uiTouristEmail, code: uiVerificationCode },
    });
    expect(reusedVerificationCode.status()).toBe(400);
    console.info("[E2E checkpoint] UI email verification complete");

    const uiApiSessionPage = await browser.newPage();
    const uiApiLogin = await uiApiSessionPage.request.post("/api/auth/login", { headers: { origin: "http://localhost:3100" }, data: { email: uiTouristEmail, password: uiTouristPassword } });
    expect(uiApiLogin.status()).toBe(200);
    expect(await (await uiApiSessionPage.request.get("/api/auth/me")).json()).toMatchObject({ user: { email: uiTouristEmail } });

    await verificationPage.goto("/forgot-password");
    await verificationPage.getByLabel("Email").fill(uiTouristEmail);
    const uiResetRequest = verificationPage.waitForResponse((response) => response.url().includes("/api/auth/password-reset"), { timeout: 30_000 });
    await verificationPage.getByRole("button", { name: "Send reset code" }).click();
    expect((await uiResetRequest).status()).toBe(200);
    await expect(verificationPage.getByRole("status")).toContainText("If the account exists");
    const uiResetCode = await takePasswordResetCode(uiTouristEmail);
    const resetForm = verificationPage.locator("form.form-card");
    await resetForm.getByLabel("Six-digit reset code").fill(uiResetCode);
    await resetForm.getByLabel("New password").fill("short");
    await resetForm.getByRole("button", { name: "Update password" }).click();
    await expect(resetForm.getByRole("alert")).toHaveText("Password must be at least 10 characters.");

    const newUiPassword = "E2E-UI-Tourist-Password-Updated-123!";
    await resetForm.getByLabel("New password").fill(newUiPassword);
    await resetForm.getByRole("button", { name: "Update password" }).click();
    await expect(resetForm.getByRole("status")).toHaveText("Password updated. You can now log in.");
    const uiUserAfterReset = await prisma.user.findUniqueOrThrow({ where: { email: uiTouristEmail }, select: { passwordHash: true } });
    expect(await bcrypt.compare(newUiPassword, uiUserAfterReset.passwordHash)).toBe(true);
    expect((await (await verificationPage.request.get("/api/auth/me")).json()).user).toBeNull();
    expect((await (await uiApiSessionPage.request.get("/api/auth/me")).json()).user).toBeNull();
    expect((await verificationPage.request.get("/api/bookings")).status()).toBe(401);
    expect((await uiApiSessionPage.request.get("/api/bookings")).status()).toBe(401);
    const reusedResetCode = await verificationPage.request.post("/api/auth/password-reset", {
      headers: { origin: "http://localhost:3100" },
      data: { email: uiTouristEmail, code: uiResetCode, password: newUiPassword },
    });
    expect(reusedResetCode.status()).toBe(400);
    console.info("[E2E checkpoint] UI password reset complete");
    await uiApiSessionPage.close();
    await verificationPage.close();

    const unauthorized = await ownerPage.request.get("/api/agency?agencyId=not-a-membership");
    expect(unauthorized.status()).toBe(403);
    expect(browserErrors).toEqual([]);
  } finally {
    await cleanup();
    await page.close();
  }
});

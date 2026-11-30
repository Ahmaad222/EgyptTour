import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { randomBytes, randomUUID } from "node:crypto";
import bcrypt from "bcryptjs";
import { PrismaClient } from "@prisma/client";
import { consumeEmailVerification, resetPasswordWithToken } from "@/lib/auth-operations";
import { consumeEmailVerificationCode, issueEmailVerificationCode } from "@/lib/email-verification";
import { getSessionForToken, hashToken } from "@/lib/auth";
import { getOptionalTestDatabaseUrl, INACTIVE_TEST_DATABASE_URL } from "../../scripts/test-database-safety.mjs";

const testUrl = getOptionalTestDatabaseUrl();
const enabled = process.env.RUN_PG_INTEGRATION === "true";
const pgDescribe = enabled ? describe : describe.skip;
const prisma = new PrismaClient({ datasources: { db: { url: testUrl ?? INACTIVE_TEST_DATABASE_URL } } });
const marker = randomUUID();
let userId = "";
const userIds: string[] = [];

async function createToken(type: "EMAIL_VERIFY" | "PASSWORD_RESET", expiresAt: Date) {
  const raw = randomBytes(32).toString("base64url");
  await prisma.authToken.create({ data: { userId, type, tokenHash: hashToken(raw), expiresAt } });
  return raw;
}

pgDescribe("PostgreSQL authentication security", () => {
  beforeAll(async () => {
    const user = await prisma.user.create({ data: { email: `auth-${marker}@integration.local`, name: "Auth Security Test", passwordHash: await bcrypt.hash("Old-Password-123!", 4) } });
    userId = user.id;
    userIds.push(user.id);
  });

  afterAll(async () => {
    if (userIds.length) await prisma.user.deleteMany({ where: { id: { in: userIds } } });
    await prisma.$disconnect();
  });

  it("verifies only the matching user, rejects expired/invalid/used tokens, and replaces the old link", async () => {
    const now = new Date("2030-04-05T12:00:00Z");
    const expired = await createToken("EMAIL_VERIFY", new Date(now.getTime() - 1));
    const old = await createToken("EMAIL_VERIFY", new Date(now.getTime() + 60_000));
    await prisma.authToken.updateMany({ where: { userId, type: "EMAIL_VERIFY", usedAt: null }, data: { usedAt: now } });
    const current = await createToken("EMAIL_VERIFY", new Date(now.getTime() + 24 * 60 * 60_000));
    expect(await prisma.authToken.findUnique({ where: { tokenHash: hashToken(current) } })).toMatchObject({ tokenHash: hashToken(current) });
    expect(hashToken(current)).not.toBe(current);
    expect(await consumeEmailVerification("invalid-token-value-that-is-long-enough", now, prisma)).toBe(false);
    expect(await consumeEmailVerification(expired, now, prisma)).toBe(false);
    expect(await consumeEmailVerification(old, now, prisma)).toBe(false);
    expect(await consumeEmailVerification(current, now, prisma)).toBe(true);
    expect(await consumeEmailVerification(current, now, prisma)).toBe(false);
    expect((await prisma.user.findUniqueOrThrow({ where: { id: userId } })).emailVerifiedAt).toEqual(now);

    const secondUser = await prisma.user.create({ data: { email: `auth-other-${marker}@integration.local`, name: "Other Account", passwordHash: "unused" } });
    userIds.push(secondUser.id);
    const secondRaw = randomBytes(32).toString("base64url");
    await prisma.authToken.create({ data: { userId: secondUser.id, type: "EMAIL_VERIFY", tokenHash: hashToken(secondRaw), expiresAt: new Date(now.getTime() + 60_000) } });
    expect(await consumeEmailVerification(secondRaw, now, prisma)).toBe(true);
    expect((await prisma.user.findUniqueOrThrow({ where: { id: userId } })).emailVerifiedAt).toEqual(now);
    expect((await prisma.user.findUniqueOrThrow({ where: { id: secondUser.id } })).emailVerifiedAt).toEqual(now);
  });

  it("verifies a six-digit code once and locks the code after five failed attempts", async () => {
    const email = `otp-${marker}@integration.local`;
    const user = await prisma.user.create({
      data: { email, name: "OTP Security Test", passwordHash: await bcrypt.hash("Otp-Password-123!", 4) },
    });
    userIds.push(user.id);

    const now = new Date("2030-04-05T12:00:00Z");
    const code = await issueEmailVerificationCode(user.id, email, prisma, now);
    const wrongCode = code === "000000" ? "000001" : "000000";

    for (let attempt = 0; attempt < 5; attempt += 1) {
      expect(await consumeEmailVerificationCode(email, wrongCode, prisma, now)).toBe(false);
    }
    expect(await consumeEmailVerificationCode(email, code, prisma, now)).toBe(false);
    expect((await prisma.user.findUnique({ where: { id: user.id } }))?.emailVerifiedAt).toBeNull();
  });

  it("accepts a valid six-digit code only once", async () => {
    const email = `otp-valid-${marker}@integration.local`;
    const user = await prisma.user.create({
      data: { email, name: "OTP Valid Test", passwordHash: await bcrypt.hash("Otp-Password-123!", 4) },
    });
    userIds.push(user.id);

    const now = new Date("2030-04-05T12:00:00Z");
    const code = await issueEmailVerificationCode(user.id, email, prisma, now);
    expect(await consumeEmailVerificationCode(email, code, prisma, now)).toBe(true);
    expect(await consumeEmailVerificationCode(email, code, prisma, now)).toBe(false);
    expect((await prisma.user.findUnique({ where: { id: user.id } }))?.emailVerifiedAt).toEqual(now);
  });

  it("rejects reset tokens for another email and expired or reused reset tokens", async () => {
    const now = new Date("2030-04-05T12:00:00Z");
    const expired = await createToken("PASSWORD_RESET", new Date(now.getTime() - 1));
    const valid = await createToken("PASSWORD_RESET", new Date(now.getTime() + 60_000));
    const email = (await prisma.user.findUniqueOrThrow({ where: { id: userId } })).email;
    expect(await resetPasswordWithToken({ rawToken: expired, password: "New-Password-123!", now }, prisma)).toBe(false);
    expect(await resetPasswordWithToken({ rawToken: valid, email: "someone-else@integration.local", password: "New-Password-123!", now }, prisma)).toBe(false);
    expect(await resetPasswordWithToken({ rawToken: "invalid-reset-token-long-enough", password: "New-Password-123!", now }, prisma)).toBe(false);
    expect(await resetPasswordWithToken({ rawToken: valid, email, password: "New-Password-123!", now }, prisma)).toBe(true);
    expect(await resetPasswordWithToken({ rawToken: valid, email, password: "Another-Password-123!", now }, prisma)).toBe(false);
    expect(await bcrypt.compare("New-Password-123!", (await prisma.user.findUniqueOrThrow({ where: { id: userId } })).passwordHash)).toBe(true);
  });

  it("invalidates existing sessions after password reset and immediately rejects suspended users", async () => {
    const rawSession = randomBytes(32).toString("base64url");
    const secondRawSession = randomBytes(32).toString("base64url");
    const rawReset = await createToken("PASSWORD_RESET", new Date(Date.now() + 60_000));
    await prisma.session.create({ data: { userId, tokenHash: hashToken(rawSession), expiresAt: new Date(Date.now() + 60_000) } });
    await prisma.session.create({ data: { userId, tokenHash: hashToken(secondRawSession), expiresAt: new Date(Date.now() + 60_000) } });
    expect(await getSessionForToken(rawSession, prisma)).not.toBeNull();
    expect(await getSessionForToken(secondRawSession, prisma)).not.toBeNull();
    expect(await resetPasswordWithToken({ rawToken: rawReset, password: "Reset-Password-123!" }, prisma)).toBe(true);
    expect(await getSessionForToken(rawSession, prisma)).toBeNull();
    expect(await getSessionForToken(secondRawSession, prisma)).toBeNull();

    const afterResetRaw = randomBytes(32).toString("base64url");
    await prisma.session.create({ data: { userId, tokenHash: hashToken(afterResetRaw), expiresAt: new Date(Date.now() + 60_000) } });
    expect(await getSessionForToken(afterResetRaw, prisma)).not.toBeNull();
    const expiredSession = randomBytes(32).toString("base64url");
    await prisma.session.create({ data: { userId, tokenHash: hashToken(expiredSession), expiresAt: new Date(Date.now() - 1) } });
    expect(await getSessionForToken(expiredSession, prisma)).toBeNull();
    await prisma.user.update({ where: { id: userId }, data: { isActive: false } });
    expect(await getSessionForToken(afterResetRaw, prisma)).toBeNull();
  });
});

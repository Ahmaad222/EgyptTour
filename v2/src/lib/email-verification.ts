import { createHmac, randomInt, timingSafeEqual } from "node:crypto";
import type { PrismaClient } from "@prisma/client";
import { prisma } from "@/lib/prisma";

export const EMAIL_VERIFICATION_TTL_MS = 10 * 60 * 1000;
export const EMAIL_VERIFICATION_MAX_ATTEMPTS = 5;

export function hasEmailVerificationSecret(
  pepper = process.env.AUTH_TOKEN_PEPPER,
  nodeEnv = process.env.NODE_ENV,
): boolean {
  if (nodeEnv !== "production") return true;
  const value = pepper?.trim() || "";
  return value.length >= 32 && !/(change[_ -]?me|placeholder|example)/i.test(value);
}

export function generateEmailVerificationCode(): string {
  return String(randomInt(0, 1_000_000)).padStart(6, "0");
}

export function hashEmailVerificationCode(
  email: string,
  code: string,
  pepper = process.env.AUTH_TOKEN_PEPPER,
): string {
  const secret = pepper?.trim() || (process.env.NODE_ENV === "production" ? "" : "egypt-tour-local-otp-pepper");
  if (!secret || (process.env.NODE_ENV === "production" && !hasEmailVerificationSecret(secret, "production"))) {
    throw new Error("AUTH_TOKEN_PEPPER must be a unique random secret of at least 32 characters before email verification is enabled.");
  }
  return createHmac("sha256", secret)
    .update(`${email.trim().toLowerCase()}:${code}`)
    .digest("hex");
}

export async function issueEmailVerificationCode(
  userId: string,
  email: string,
  db: PrismaClient = prisma,
  now = new Date(),
): Promise<string> {
  const code = generateEmailVerificationCode();
  const tokenHash = hashEmailVerificationCode(email, code);

  await db.$transaction(async (tx) => {
    await tx.authToken.updateMany({
      where: { userId, type: "EMAIL_VERIFY", usedAt: null },
      data: { usedAt: now },
    });
    await tx.authToken.create({
      data: {
        userId,
        type: "EMAIL_VERIFY",
        tokenHash,
        expiresAt: new Date(now.getTime() + EMAIL_VERIFICATION_TTL_MS),
      },
    });
  });

  return code;
}

export async function consumeEmailVerificationCode(
  email: string,
  code: string,
  db: PrismaClient = prisma,
  now = new Date(),
  options: { allowVerifiedUser?: boolean } = {},
): Promise<boolean> {
  const normalizedEmail = email.trim().toLowerCase();
  const expectedHash = hashEmailVerificationCode(normalizedEmail, code);

  return db.$transaction(async (tx) => {
    const user = await tx.user.findUnique({
      where: { email: normalizedEmail },
      select: { id: true, emailVerifiedAt: true },
    });
    if (!user) return false;
    if (options.allowVerifiedUser ? !user.emailVerifiedAt : Boolean(user.emailVerifiedAt)) return false;

    const token = await tx.authToken.findFirst({
      where: {
        userId: user.id,
        type: "EMAIL_VERIFY",
        usedAt: null,
        expiresAt: { gt: now },
      },
      orderBy: { createdAt: "desc" },
    });
    if (!token || token.attempts >= EMAIL_VERIFICATION_MAX_ATTEMPTS) return false;

    const storedHashBytes = Buffer.from(token.tokenHash, "hex");
    const expectedHashBytes = Buffer.from(expectedHash, "hex");
    const matches = storedHashBytes.length === expectedHashBytes.length
      && timingSafeEqual(storedHashBytes, expectedHashBytes);

    if (!matches) {
      const updated = await tx.authToken.updateMany({
        where: { id: token.id, usedAt: null, attempts: token.attempts, expiresAt: { gt: now } },
        data: { attempts: { increment: 1 } },
      });
      if (updated.count === 1 && token.attempts + 1 >= EMAIL_VERIFICATION_MAX_ATTEMPTS) {
        await tx.authToken.updateMany({
          where: { id: token.id, usedAt: null },
          data: { usedAt: now },
        });
      }
      return false;
    }

    const claimed = await tx.authToken.updateMany({
      where: {
        id: token.id,
        tokenHash: expectedHash,
        usedAt: null,
        expiresAt: { gt: now },
        attempts: { lt: EMAIL_VERIFICATION_MAX_ATTEMPTS },
      },
      data: { usedAt: now },
    });
    if (claimed.count !== 1) return false;

    if (!options.allowVerifiedUser) {
      await tx.user.update({ where: { id: user.id }, data: { emailVerifiedAt: now } });
    }
    await tx.authToken.updateMany({
      where: { userId: user.id, type: "EMAIL_VERIFY", usedAt: null },
      data: { usedAt: now },
    });
    return true;
  });
}

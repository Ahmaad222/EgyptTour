import { createHash, randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { prisma } from "@/lib/prisma";
import type { PrismaClient } from "@prisma/client";
import { isEmailVerificationRequired } from "@/lib/auth-config";

const COOKIE = "egypt_session";
const hash = (value: string) => createHash("sha256").update(value).digest("hex");

export async function createSession(userId: string) {
  const raw = randomBytes(32).toString("base64url");
  const expiresAt = new Date(Date.now() + 1000 * 60 * 60 * 24 * 14);
  await prisma.session.create({ data: { userId, tokenHash: hash(raw), expiresAt } });
  (await cookies()).set(COOKIE, raw, { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", expires: expiresAt });
}

export async function getSession() {
  const raw = (await cookies()).get(COOKIE)?.value;
  if (!raw) return null;
  return getSessionForToken(raw);
}

export async function getSessionForToken(raw: string, db: PrismaClient = prisma) {
  const session = await db.session.findUnique({ where: { tokenHash: hash(raw) }, include: { user: { include: { memberships: { include: { agency: true } } } } } });
  if (!session || session.expiresAt <= new Date() || !session.user.isActive) return null;
  if (isEmailVerificationRequired() && !session.user.emailVerifiedAt) return null;
  return {
    id: session.user.id,
    email: session.user.email,
    name: session.user.name,
    platformRole: session.user.platformRole,
    accountType: session.user.accountType,
    emailVerifiedAt: session.user.emailVerifiedAt,
    memberships: session.user.memberships,
  };
}

export function ensureVerified(session: NonNullable<Awaited<ReturnType<typeof getSession>>>) {
  if (isEmailVerificationRequired() && !session.emailVerifiedAt) {
    throw new Error("Verify your email before continuing.");
  }
}

export async function destroySession() {
  const jar = await cookies();
  const raw = jar.get(COOKIE)?.value;
  if (raw) await prisma.session.deleteMany({ where: { tokenHash: hash(raw) } });
  jar.delete(COOKIE);
}

export function hashToken(value: string) { return hash(value); }
export function randomToken() { return randomBytes(32).toString("base64url"); }

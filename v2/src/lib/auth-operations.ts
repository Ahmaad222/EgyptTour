import { Prisma, type PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { hashToken } from "@/lib/auth";

export async function consumeEmailVerification(rawToken: string, now = new Date(), db: PrismaClient = prisma) {
  const tokenHash = hashToken(rawToken);
  return db.$transaction(async (tx) => {
    const claimed = await tx.authToken.updateMany({ where: { tokenHash, type: "EMAIL_VERIFY", usedAt: null, expiresAt: { gt: now } }, data: { usedAt: now } });
    if (claimed.count !== 1) return false;
    const token = await tx.authToken.findUnique({ where: { tokenHash }, select: { userId: true } });
    if (!token) return false;
    await tx.user.update({ where: { id: token.userId }, data: { emailVerifiedAt: now } });
    return true;
  });
}

export async function resetPasswordWithToken(input: { rawToken: string; password: string; email?: string; now?: Date }, db: PrismaClient = prisma) {
  const now = input.now ?? new Date();
  const tokenHash = hashToken(input.rawToken);
  const preview = await db.authToken.findUnique({ where: { tokenHash }, include: { user: { select: { email: true } } } });
  if (!preview || preview.type !== "PASSWORD_RESET" || preview.usedAt || preview.expiresAt <= now) return false;
  if (input.email && preview.user.email !== input.email.trim().toLowerCase()) return false;
  const passwordHash = await bcrypt.hash(input.password, 12);
  return db.$transaction(async (tx) => {
    const token = await tx.authToken.findUnique({ where: { tokenHash }, include: { user: { select: { email: true } } } });
    if (!token || token.type !== "PASSWORD_RESET" || token.usedAt || token.expiresAt <= now) return false;
    if (input.email && token.user.email !== input.email.trim().toLowerCase()) return false;
    const claimed = await tx.authToken.updateMany({ where: { id: token.id, type: "PASSWORD_RESET", usedAt: null, expiresAt: { gt: now } }, data: { usedAt: now } });
    if (claimed.count !== 1) return false;
    await tx.user.update({ where: { id: token.userId }, data: { passwordHash, emailVerifiedAt: now } });
    await tx.session.deleteMany({ where: { userId: token.userId } });
    return true;
  }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
}

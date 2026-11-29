import { NextResponse } from "next/server";
import { randomInt } from "node:crypto";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { hashToken } from "@/lib/auth";
import { sendTransactionalEmail, emailCodeMessage } from "@/lib/email";
import { errorResponse } from "@/lib/http";
import { assertSameOrigin, rateLimit } from "@/lib/security";
export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    const { email } = z.object({ email: z.string().trim().pipe(z.email()) }).parse(await request.json());
    const normalized = email.toLowerCase();
    const limited = rateLimit(request, "auth-verification-resend", 3, 15 * 60_000, normalized);
    if (limited) return limited;
    const user = await prisma.user.findUnique({ where: { email: normalized } });
    if (user && !user.emailVerifiedAt) {
      const code = String(randomInt(0, 1_000_000)).padStart(6, "0");
      const now = new Date();
      await prisma.$transaction(async (tx) => {
        await tx.authToken.updateMany({ where: { userId: user.id, type: "EMAIL_VERIFY", usedAt: null }, data: { usedAt: now } });
        await tx.authToken.create({ data: { userId: user.id, type: "EMAIL_VERIFY", tokenHash: hashToken(code), expiresAt: new Date(now.getTime() + 10 * 60_000) } });
      });
      await sendTransactionalEmail({ to: user.email, ...emailCodeMessage(code, "verify") });
    }
    return NextResponse.json({ ok: true, message: "If the account needs verification, a code has been sent." });
  } catch (error) { return errorResponse(error); }
}

import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { hashToken, randomToken } from "@/lib/auth";
import { errorResponse } from "@/lib/http";
import { assertSameOrigin, localPreviewOrigin, rateLimit } from "@/lib/security";

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    const { email } = z.object({ email: z.string().trim().pipe(z.email()).transform((value) => value.toLowerCase()) }).parse(await request.json());
    const limited = rateLimit(request, "auth-verification-resend", 3, 60 * 60_000, email);
    if (limited) return limited;
    const user = await prisma.user.findUnique({ where: { email }, select: { id: true, email: true, emailVerifiedAt: true } });
    if (user && !user.emailVerifiedAt) {
      const token = randomToken();
      const now = new Date();
      await prisma.$transaction(async (tx) => {
        await tx.authToken.updateMany({ where: { userId: user.id, type: "EMAIL_VERIFY", usedAt: null }, data: { usedAt: now } });
        await tx.authToken.create({ data: { userId: user.id, type: "EMAIL_VERIFY", tokenHash: hashToken(token), expiresAt: new Date(now.getTime() + 24 * 60 * 60_000) } });
      });
      const origin = localPreviewOrigin();
      if (origin) console.info(`[local email preview] Verify ${user.email}: ${origin}/verify?token=${token}`);
    }
    return NextResponse.json({ ok: true, message: "If this account needs verification, a new link was sent." });
  } catch (error) { return errorResponse(error); }
}

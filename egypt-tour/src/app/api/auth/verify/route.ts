import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { hashToken, createSession } from "@/lib/auth";
import { consumeEmailVerification } from "@/lib/auth-operations";
import { errorResponse } from "@/lib/http";
import { assertSameOrigin, rateLimit } from "@/lib/security";
export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    const body = z.object({ email: z.string().email().optional(), code: z.string().regex(/^[0-9]{6}$/).optional(), token: z.string().min(20).optional() }).refine((v) => Boolean(v.token || (v.email && v.code))).parse(await request.json());
    const limited = rateLimit(request, "auth-verify", 8, 15 * 60_000, body.email || body.token);
    if (limited) return limited;
    if (body.token) {
      const verified = await consumeEmailVerification(body.token);
      if (!verified) throw new Error("Verification link is expired or already used.");
      return NextResponse.json({ ok: true });
    }
    const email = body.email!.trim().toLowerCase();
    const user = await prisma.user.findUnique({ where: { email } });
    if (!user || user.emailVerifiedAt) throw new Error("Verification code is invalid or expired.");
    const tokenHash = hashToken(body.code!);
    const now = new Date();
    const claimed = await prisma.authToken.updateMany({ where: { userId: user.id, type: "EMAIL_VERIFY", tokenHash, usedAt: null, expiresAt: { gt: now } }, data: { usedAt: now } });
    if (claimed.count !== 1) throw new Error("Verification code is invalid or expired.");
    await prisma.user.update({ where: { id: user.id }, data: { emailVerifiedAt: now } });
    await createSession(user.id);
    return NextResponse.json({ ok: true });
  } catch (error) { return errorResponse(error); }
}

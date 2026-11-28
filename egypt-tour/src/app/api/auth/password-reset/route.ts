import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { randomToken } from "@/lib/auth";
import { hashToken } from "@/lib/auth";
import { resetPasswordWithToken } from "@/lib/auth-operations";
import { errorResponse } from "@/lib/http";
import { assertSameOrigin, localPreviewOrigin, rateLimit } from "@/lib/security";
export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    const { email, token, password } = z.object({ email: z.string().trim().pipe(z.email()).optional(), token: z.string().optional(), password: z.string().min(10).optional() }).parse(await request.json());
    const limited = rateLimit(request, "auth-password-reset", 5, 15 * 60_000, email?.trim().toLowerCase() || token || "anonymous-reset");
    if (limited) return limited;
    if (!token) {
      if (email) {
        const user = await prisma.user.findUnique({ where: { email: email.trim().toLowerCase() } });
        if (user) {
          const raw = randomToken();
          await prisma.$transaction(async (tx) => {
            const now = new Date();
            await tx.authToken.updateMany({ where: { userId: user.id, type: "PASSWORD_RESET", usedAt: null }, data: { usedAt: now } });
            await tx.authToken.create({ data: { userId: user.id, type: "PASSWORD_RESET", tokenHash: hashToken(raw), expiresAt: new Date(now.getTime() + 3600000) } });
          });
          const origin = localPreviewOrigin();
          if (origin) console.info(`[local email preview] Password reset ${user.email}: ${origin}/reset-password?token=${raw}`);
        }
      }
      return NextResponse.json({ ok: true, message: "If this account exists, a reset link was sent." });
    }
    if (!password) throw new Error("A new password is required.");
    const reset = await resetPasswordWithToken({ rawToken: token, password, email });
    if (!reset) throw new Error("Reset link is expired or already used.");
    return NextResponse.json({ ok: true });
  } catch (error) { return errorResponse(error); }
}

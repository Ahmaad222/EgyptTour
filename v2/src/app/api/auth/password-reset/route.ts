import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { randomToken, hashToken } from "@/lib/auth";
import { resetPasswordWithToken } from "@/lib/auth-operations";
import { errorResponse } from "@/lib/http";
import { assertSameOrigin, rateLimit } from "@/lib/security";
import { isEmailVerificationRequired } from "@/lib/auth-config";
import { sendPasswordResetEmail } from "@/lib/email";

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    const { email, token, password } = z.object({
      email: z.string().trim().pipe(z.email()).transform((value) => value.toLowerCase()).optional(),
      token: z.string().min(20).max(256).optional(),
      password: z.string().min(10).max(100).optional(),
    }).parse(await request.json());
    const limited = rateLimit(request, "auth-password-reset", 5, 15 * 60_000, email || token || "anonymous-reset");
    if (limited) return limited;

    if (!token) {
      if (email) {
        const user = await prisma.user.findUnique({
          where: { email },
          select: { id: true, email: true, emailVerifiedAt: true },
        });
        if (user && (!isEmailVerificationRequired() || user.emailVerifiedAt)) {
          const raw = randomToken();
          const now = new Date();
          await prisma.$transaction(async (tx) => {
            await tx.authToken.updateMany({
              where: { userId: user.id, type: "PASSWORD_RESET", usedAt: null },
              data: { usedAt: now },
            });
            await tx.authToken.create({
              data: {
                userId: user.id,
                type: "PASSWORD_RESET",
                tokenHash: hashToken(raw),
                expiresAt: new Date(now.getTime() + 60 * 60_000),
              },
            });
          });

          try {
            const baseUrl = process.env.APP_URL?.trim() || new URL(request.url).origin;
            const resetUrl = new URL("/reset-password", baseUrl);
            resetUrl.searchParams.set("token", raw);
            await sendPasswordResetEmail({ to: user.email, resetUrl: resetUrl.toString() });
          } catch (emailError) {
            console.error("[auth] Password reset email could not be delivered.", emailError);
          }
        }
      }
      return NextResponse.json({ ok: true, message: "If this account exists, a password reset link has been sent." });
    }

    if (!password) throw new Error("A new password is required.");
    const reset = await resetPasswordWithToken({ rawToken: token, password, email });
    if (!reset) throw new Error("Reset link is expired or already used.");
    return NextResponse.json({ ok: true, message: "Password updated. You can now log in." });
  } catch (error) {
    return errorResponse(error);
  }
}

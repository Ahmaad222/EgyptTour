import { NextResponse } from "next/server";
import { randomInt } from "node:crypto";
import { z } from "zod";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { hashToken } from "@/lib/auth";
import { resetPasswordWithToken } from "@/lib/auth-operations";
import { sendTransactionalEmail, emailCodeMessage } from "@/lib/email";
import { errorResponse } from "@/lib/http";
import { assertSameOrigin, rateLimit } from "@/lib/security";
export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    const body = z.object({ email: z.string().trim().pipe(z.email()).optional(), token: z.string().optional(), code: z.string().regex(/^[0-9]{6}$/).optional(), password: z.string().min(10).max(100).optional() }).parse(await request.json());
    const limited = rateLimit(request, "auth-password-reset", 5, 15 * 60_000, body.email?.trim().toLowerCase() || body.token || body.code || "anonymous-reset");
    if (limited) return limited;
    if (!body.token && !body.code) {
      if (body.email) {
        const user = await prisma.user.findUnique({ where: { email: body.email.trim().toLowerCase() } });
        if (user) {
          const code = String(randomInt(0, 1_000_000)).padStart(6, "0");
          const now = new Date();
          await prisma.$transaction(async (tx) => {
            await tx.authToken.updateMany({ where: { userId: user.id, type: "PASSWORD_RESET", usedAt: null }, data: { usedAt: now } });
            await tx.authToken.create({ data: { userId: user.id, type: "PASSWORD_RESET", tokenHash: hashToken(code), expiresAt: new Date(now.getTime() + 10 * 60_000) } });
          });
          await sendTransactionalEmail({ to: user.email, ...emailCodeMessage(code, "reset") });
        }
      }
      return NextResponse.json({ ok: true, message: "If this account exists, a reset code has been sent." });
    }
    if (!body.password || (!body.email && !body.token)) throw new Error("Email and new password are required.");
    if (body.token) {
      const reset = await resetPasswordWithToken({ rawToken: body.token, password: body.password, email: body.email });
      if (!reset) throw new Error("Reset link is expired or already used.");
    } else {
      const resetEmail = body.email?.trim().toLowerCase();
      if (!resetEmail) throw new Error("Email and new password are required.");
      const user = await prisma.user.findUnique({ where: { email: resetEmail } });
      if (!user) throw new Error("Reset code is invalid or expired.");
      const now = new Date();
      const tokenHash = hashToken(body.code!);
      const claimed = await prisma.authToken.updateMany({ where: { userId: user.id, type: "PASSWORD_RESET", tokenHash, usedAt: null, expiresAt: { gt: now } }, data: { usedAt: now } });
      if (claimed.count !== 1) throw new Error("Reset code is invalid or expired.");
      await prisma.$transaction(async (tx) => {
        await tx.user.update({ where: { id: user.id }, data: { passwordHash: await bcrypt.hash(body.password!, 12) } });
        await tx.session.deleteMany({ where: { userId: user.id } });
      });
    }
    return NextResponse.json({ ok: true });
  } catch (error) { return errorResponse(error); }
}

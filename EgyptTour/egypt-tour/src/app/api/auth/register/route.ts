import { NextResponse } from "next/server";
import { randomInt } from "node:crypto";
import { z } from "zod";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { createSession, hashToken } from "@/lib/auth";
import { isEmailVerificationRequired } from "@/lib/auth-config";
import { sendTransactionalEmail, emailCodeMessage } from "@/lib/email";
import { errorResponse } from "@/lib/http";
import { assertSameOrigin, rateLimit } from "@/lib/security";
const schema = z.object({ name: z.string().trim().min(2).max(100), email: z.string().trim().pipe(z.email()).transform((v) => v.toLowerCase()), password: z.string().min(10).max(100) });
export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    const data = schema.parse(await request.json());
    const limited = rateLimit(request, "auth-register", 5, 15 * 60_000, data.email);
    if (limited) return limited;
    const { password, ...profile } = data;
    const requiresEmailVerification = isEmailVerificationRequired();
    const now = new Date();
    const user = await prisma.user.create({
      data: {
        ...profile,
        passwordHash: await bcrypt.hash(password, 12),
        emailVerifiedAt: requiresEmailVerification ? null : now,
      },
      select: { id: true, name: true, email: true },
    });

    if (requiresEmailVerification) {
      const code = String(randomInt(0, 1_000_000)).padStart(6, "0");
      await prisma.authToken.create({
        data: { userId: user.id, type: "EMAIL_VERIFY", tokenHash: hashToken(code), expiresAt: new Date(now.getTime() + 10 * 60_000) },
      });
      await sendTransactionalEmail({ to: user.email, ...emailCodeMessage(code, "verify") });
    } else {
      await createSession(user.id);
    }

    return NextResponse.json({
      user,
      requiresEmailVerification,
      message: requiresEmailVerification ? "Enter the verification code sent to your email." : "Account created successfully.",
    }, { status: 201 });
  } catch (error) { return errorResponse(error); }
}

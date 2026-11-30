import { NextResponse } from "next/server";
import { z } from "zod";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { createSession } from "@/lib/auth";
import { errorResponse } from "@/lib/http";
import { assertSameOrigin, rateLimit } from "@/lib/security";
import { isAdminEmailOtpRequired, isEmailVerificationRequired } from "@/lib/auth-config";
import { hasEmailVerificationSecret, issueEmailVerificationCode } from "@/lib/email-verification";
import { hasTransactionalEmailConfiguration, sendAdminLoginCodeEmail } from "@/lib/email";

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    const { email, password, audience } = z.object({
      email: z.string().trim().pipe(z.email()),
      password: z.string().min(1),
      audience: z.enum(["ADMIN"]).optional(),
    }).parse(await request.json());
    const normalizedEmail = email.trim().toLowerCase();
    const limited = rateLimit(request, "auth-login", 10, 15 * 60_000, normalizedEmail);
    if (limited) return limited;

    const user = await prisma.user.findUnique({ where: { email: normalizedEmail } });
    if (!user || !user.isActive || !(await bcrypt.compare(password, user.passwordHash))) {
      return NextResponse.json({ error: "Email or password is incorrect." }, { status: 401 });
    }

    if (audience === "ADMIN" && user.platformRole !== "SUPER_ADMIN") {
      return NextResponse.json({ error: "Email or password is incorrect." }, { status: 401 });
    }
    if (!audience && user.platformRole === "SUPER_ADMIN") {
      return NextResponse.json({ error: "Please use the administrator sign-in page." }, { status: 403 });
    }
    if (isEmailVerificationRequired() && !user.emailVerifiedAt) {
      return NextResponse.json({
        error: "Verify your email before signing in.",
        requiresEmailVerification: true,
        user: { email: user.email },
      }, { status: 403 });
    }

    if (audience === "ADMIN" && isAdminEmailOtpRequired()) {
      if (!user.emailVerifiedAt) {
        return NextResponse.json({ error: "The administrator email must be verified before sign-in." }, { status: 403 });
      }
      if (!hasEmailVerificationSecret() || !hasTransactionalEmailConfiguration()) {
        return NextResponse.json({ error: "Administrator email verification is not configured. Contact the platform owner." }, { status: 503 });
      }
      const code = await issueEmailVerificationCode(user.id, user.email);
      try {
        await sendAdminLoginCodeEmail({ to: user.email, code });
      } catch (emailError) {
        console.error("[auth] Administrator sign-in code could not be delivered.", emailError);
        return NextResponse.json({ error: "The administrator sign-in code could not be sent. Please try again later." }, { status: 503 });
      }
      return NextResponse.json({
        requiresAdminVerification: true,
        user: { email: user.email },
        message: "A one-time administrator sign-in code has been sent to your email.",
      });
    }

    await createSession(user.id);
    return NextResponse.json({
      user: { id: user.id, name: user.name, email: user.email, platformRole: user.platformRole, accountType: user.accountType },
    });
  } catch (error) {
    return errorResponse(error);
  }
}

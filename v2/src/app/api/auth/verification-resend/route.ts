import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { hasEmailVerificationSecret, issueEmailVerificationCode } from "@/lib/email-verification";
import { hasTransactionalEmailConfiguration, sendVerificationCodeEmail } from "@/lib/email";
import { isEmailVerificationRequired } from "@/lib/auth-config";
import { errorResponse } from "@/lib/http";
import { assertSameOrigin, rateLimit } from "@/lib/security";

const genericMessage = "If this account needs verification, a new code has been sent.";

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    const { email } = z.object({
      email: z.string().trim().pipe(z.email()).transform((value) => value.toLowerCase()),
    }).parse(await request.json());
    const limited = rateLimit(request, "auth-verification-resend", 3, 15 * 60_000, email);
    if (limited) return limited;

    if (!isEmailVerificationRequired()) return NextResponse.json({ message: genericMessage });
    if (process.env.NODE_ENV === "production" && (!hasTransactionalEmailConfiguration() || !hasEmailVerificationSecret())) {
      return NextResponse.json({ error: "Email delivery is not configured. Please contact the platform administrator." }, { status: 503 });
    }

    const user = await prisma.user.findUnique({
      where: { email },
      select: { id: true, email: true, emailVerifiedAt: true },
    });
    if (user && !user.emailVerifiedAt) {
      const code = await issueEmailVerificationCode(user.id, user.email);
      await sendVerificationCodeEmail({ to: user.email, code });
    }

    return NextResponse.json({ message: genericMessage });
  } catch (error) {
    return errorResponse(error);
  }
}

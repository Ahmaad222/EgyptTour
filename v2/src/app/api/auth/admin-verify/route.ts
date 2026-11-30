import { NextResponse } from "next/server";
import { z } from "zod";
import { createSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { consumeEmailVerificationCode } from "@/lib/email-verification";
import { errorResponse } from "@/lib/http";
import { assertSameOrigin, rateLimit } from "@/lib/security";
import { isAdminEmailOtpRequired } from "@/lib/auth-config";

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    if (!isAdminEmailOtpRequired()) {
      return NextResponse.json({ error: "Administrator email verification is not enabled." }, { status: 404 });
    }
    const { email, code } = z.object({
      email: z.string().trim().pipe(z.email()).transform((value) => value.toLowerCase()),
      code: z.string().regex(/^\d{6}$/),
    }).parse(await request.json());
    const limited = rateLimit(request, "auth-admin-verify", 5, 15 * 60_000, email);
    if (limited) return limited;

    const user = await prisma.user.findUnique({
      where: { email },
      select: { id: true, platformRole: true, isActive: true, emailVerifiedAt: true },
    });
    if (!user || user.platformRole !== "SUPER_ADMIN" || !user.isActive || !user.emailVerifiedAt) {
      return NextResponse.json({ error: "The code is invalid, expired, or has already been used." }, { status: 400 });
    }

    const verified = await consumeEmailVerificationCode(email, code, prisma, new Date(), { allowVerifiedUser: true });
    if (!verified) {
      return NextResponse.json({ error: "The code is invalid, expired, or has already been used." }, { status: 400 });
    }

    await createSession(user.id);
    return NextResponse.json({ ok: true });
  } catch (error) {
    return errorResponse(error);
  }
}

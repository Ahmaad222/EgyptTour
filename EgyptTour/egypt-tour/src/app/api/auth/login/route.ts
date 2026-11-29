import { NextResponse } from "next/server";
import { z } from "zod";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { createSession } from "@/lib/auth";
import { isEmailVerificationRequired } from "@/lib/auth-config";
import { errorResponse } from "@/lib/http";
import { assertSameOrigin, rateLimit } from "@/lib/security";

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    const { email, password } = z.object({ email: z.string().trim().pipe(z.email()), password: z.string().min(1) }).parse(await request.json());
    const normalizedEmail = email.trim().toLowerCase();
    const limited = rateLimit(request, "auth-login", 10, 15 * 60_000, normalizedEmail);
    if (limited) return limited;
    const user = await prisma.user.findUnique({ where: { email: normalizedEmail } });
    if (!user || !user.isActive || !(await bcrypt.compare(password, user.passwordHash))) return NextResponse.json({ error: "Email or password is incorrect." }, { status: 401 });
    if (isEmailVerificationRequired() && !user.emailVerifiedAt) {
      return NextResponse.json({ error: "Please verify your email before logging in. Request a new code if needed." }, { status: 403 });
    }
    if (!user.emailVerifiedAt) {
      await prisma.user.update({ where: { id: user.id }, data: { emailVerifiedAt: new Date() } });
    }
    await createSession(user.id);
    return NextResponse.json({ user: { id: user.id, name: user.name, email: user.email, platformRole: user.platformRole } });
  } catch (error) { return errorResponse(error); }
}

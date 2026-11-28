import { NextResponse } from "next/server";
import { z } from "zod";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { createSession, hashToken, randomToken } from "@/lib/auth";
import { errorResponse } from "@/lib/http";
import { assertSameOrigin, localPreviewOrigin, rateLimit } from "@/lib/security";

const schema = z.object({ name: z.string().trim().min(2).max(100), email: z.string().trim().pipe(z.email()).transform((v) => v.toLowerCase()), password: z.string().min(10).max(100) });

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    const data = schema.parse(await request.json());
    const limited = rateLimit(request, "auth-register", 5, 15 * 60_000, data.email);
    if (limited) return limited;
    const { password, ...profile } = data;
    const user = await prisma.user.create({ data: { ...profile, passwordHash: await bcrypt.hash(password, 12) }, select: { id: true, name: true, email: true } });
    const token = randomToken();
    await prisma.authToken.create({ data: { userId: user.id, type: "EMAIL_VERIFY", tokenHash: hashToken(token), expiresAt: new Date(Date.now() + 86400000) } });
    const origin = localPreviewOrigin();
    if (origin) console.info(`[local email preview] Verify ${user.email}: ${origin}/verify?token=${token}`);
    await createSession(user.id);
    return NextResponse.json({ user, message: "Account created. Verify link printed in the development server console." }, { status: 201 });
  } catch (error) { return errorResponse(error); }
}

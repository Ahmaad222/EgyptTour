import { NextResponse } from "next/server";
import { z } from "zod";
import { createSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { consumeEmailVerificationCode } from "@/lib/email-verification";
import { errorResponse } from "@/lib/http";
import { assertSameOrigin, rateLimit } from "@/lib/security";

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    const { email, code } = z.object({
      email: z.string().trim().pipe(z.email()).transform((value) => value.toLowerCase()),
      code: z.string().regex(/^\d{6}$/),
    }).parse(await request.json());
    const limited = rateLimit(request, "auth-verify", 5, 15 * 60_000, email);
    if (limited) return limited;

    const verified = await consumeEmailVerificationCode(email, code);
    if (!verified) {
      return NextResponse.json({ error: "The code is invalid, expired, or has already been used." }, { status: 400 });
    }

    const user = await prisma.user.findUnique({ where: { email }, select: { id: true } });
    if (!user) return NextResponse.json({ error: "The account could not be found." }, { status: 404 });
    await createSession(user.id);
    return NextResponse.json({ ok: true });
  } catch (error) {
    return errorResponse(error);
  }
}

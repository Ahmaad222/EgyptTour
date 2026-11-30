import { NextResponse } from "next/server";
import { z } from "zod";
import { createSession, getSession, hashToken } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { errorResponse } from "@/lib/http";
import { assertSameOrigin, rateLimit } from "@/lib/security";

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    const session = await getSession();
    if (!session) return NextResponse.json({ error: "Sign in to the account that requested this email change, then reopen the confirmation link." }, { status: 401 });

    const { token } = z.object({ token: z.string().min(20).max(256) }).parse(await request.json());
    const limited = rateLimit(request, "auth-email-change-confirm", 5, 15 * 60_000, session.id);
    if (limited) return limited;
    const tokenHash = hashToken(token);
    const now = new Date();

    const record = await prisma.authToken.findUnique({ where: { tokenHash }, select: { id: true, userId: true, type: true, usedAt: true, expiresAt: true } });
    if (!record || record.userId !== session.id || record.type !== "EMAIL_CHANGE" || record.usedAt || record.expiresAt <= now) {
      return NextResponse.json({ error: "This email confirmation link is invalid, expired, or already used." }, { status: 400 });
    }

    const user = await prisma.user.findUnique({ where: { id: session.id }, select: { id: true, pendingEmail: true } });
    const pendingEmail = user?.pendingEmail;
    if (!pendingEmail) return NextResponse.json({ error: "There is no pending email change for this account." }, { status: 400 });

    try {
      const updated = await prisma.$transaction(async (tx) => {
        const claimed = await tx.authToken.updateMany({
          where: { id: record.id, userId: session.id, tokenHash, type: "EMAIL_CHANGE", usedAt: null, expiresAt: { gt: now } },
          data: { usedAt: now },
        });
        if (claimed.count !== 1) return false;

        await tx.user.update({
          where: { id: session.id, pendingEmail },
          data: { email: pendingEmail, pendingEmail: null, emailVerifiedAt: now },
        });
        await tx.authToken.updateMany({ where: { userId: session.id, type: "EMAIL_CHANGE", usedAt: null }, data: { usedAt: now } });
        await tx.session.deleteMany({ where: { userId: session.id } });
        return true;
      });
      if (!updated) return NextResponse.json({ error: "This email confirmation link is invalid, expired, or already used." }, { status: 400 });
    } catch (updateError) {
      console.error("[auth] Email address update failed.", updateError);
      return NextResponse.json({ error: "That email address is no longer available. Request a new email change." }, { status: 409 });
    }

    await createSession(session.id);
    return NextResponse.json({ ok: true, message: "Your email address has been updated and verified." });
  } catch (error) {
    return errorResponse(error);
  }
}

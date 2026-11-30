import { NextResponse } from "next/server";
import { z } from "zod";
import { getSession, hashToken, randomToken } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { errorResponse } from "@/lib/http";
import { assertSameOrigin, rateLimit } from "@/lib/security";
import { sendEmailChangeConfirmationEmail } from "@/lib/email";

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    const session = await getSession();
    if (!session) return NextResponse.json({ error: "Sign in before changing your email address." }, { status: 401 });

    const { newEmail } = z.object({
      newEmail: z.string().trim().pipe(z.email()).transform((value) => value.toLowerCase()),
    }).parse(await request.json());
    const limited = rateLimit(request, "auth-email-change", 3, 60 * 60_000, session.id);
    if (limited) return limited;
    if (newEmail === session.email.toLowerCase()) {
      return NextResponse.json({ error: "That is already your current email address." }, { status: 400 });
    }

    const [existing, pendingOwner] = await Promise.all([
      prisma.user.findUnique({ where: { email: newEmail }, select: { id: true } }),
      prisma.user.findFirst({ where: { pendingEmail: newEmail, NOT: { id: session.id } }, select: { id: true } }),
    ]);
    if ((existing && existing.id !== session.id) || pendingOwner) {
      return NextResponse.json({ error: "That email address is already in use or reserved by another account." }, { status: 409 });
    }

    const rawToken = randomToken();
    const tokenHash = hashToken(rawToken);
    const now = new Date();
    await prisma.$transaction(async (tx) => {
      await tx.authToken.updateMany({
        where: { userId: session.id, type: "EMAIL_CHANGE", usedAt: null },
        data: { usedAt: now },
      });
      await tx.user.update({ where: { id: session.id }, data: { pendingEmail: newEmail } });
      await tx.authToken.create({
        data: { userId: session.id, type: "EMAIL_CHANGE", tokenHash, expiresAt: new Date(now.getTime() + 60 * 60_000) },
      });
    });

    try {
      const baseUrl = process.env.APP_URL?.trim() || new URL(request.url).origin;
      const confirmUrl = new URL("/confirm-email-change", baseUrl);
      confirmUrl.searchParams.set("token", rawToken);
      await sendEmailChangeConfirmationEmail({ to: newEmail, confirmUrl: confirmUrl.toString() });
    } catch (emailError) {
      await prisma.$transaction(async (tx) => {
        await tx.user.updateMany({ where: { id: session.id, pendingEmail: newEmail }, data: { pendingEmail: null } });
        await tx.authToken.updateMany({ where: { userId: session.id, tokenHash, usedAt: null }, data: { usedAt: now } });
      });
      console.error("[auth] Email-change confirmation could not be delivered.", emailError);
      return NextResponse.json({ error: "We could not send the confirmation email. Please try again later." }, { status: 503 });
    }

    return NextResponse.json({ ok: true, message: `A confirmation link has been sent to ${newEmail}. Your current email remains active until you confirm.` });
  } catch (error) {
    return errorResponse(error);
  }
}

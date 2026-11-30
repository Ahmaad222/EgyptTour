import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getSession, hashToken, randomToken } from "@/lib/auth";
import { errorResponse } from "@/lib/http";
import { assertSameOrigin, rateLimit } from "@/lib/security";
import { sendGuideInvitationEmail } from "@/lib/email";

export async function GET() {
  try {
    const session = await getSession();
    if (!session || session.platformRole !== "SUPER_ADMIN") {
      return NextResponse.json({ error: "Administrator access is required." }, { status: 403 });
    }

    const [guides, agencies] = await Promise.all([
      prisma.guideProfile.findMany({
        where: { userId: null },
        select: { id: true, name: true, agencyId: true },
        orderBy: { name: "asc" },
      }),
      prisma.agency.findMany({
        where: { status: "APPROVED" },
        select: { id: true, name: true },
        orderBy: { name: "asc" },
      }),
    ]);
    return NextResponse.json({ guides, agencies });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    const session = await getSession();
    if (!session || session.platformRole !== "SUPER_ADMIN") {
      return NextResponse.json({ error: "Administrator access is required." }, { status: 403 });
    }

    const { guideId, agencyId, email } = z.object({
      guideId: z.string().min(1).max(128),
      agencyId: z.string().min(1).max(128),
      email: z.string().trim().pipe(z.email()).transform((value) => value.toLowerCase()),
    }).parse(await request.json());
    const limited = rateLimit(request, "admin-guide-invitation", 10, 60 * 60_000, session.id);
    if (limited) return limited;

    const [guide, agency, existingUser] = await Promise.all([
      prisma.guideProfile.findUnique({ where: { id: guideId }, select: { id: true, name: true, agencyId: true, userId: true } }),
      prisma.agency.findUnique({ where: { id: agencyId }, select: { id: true, name: true, status: true } }),
      prisma.user.findUnique({ where: { email }, select: { id: true, accountType: true } }),
    ]);
    if (!guide || !agency || agency.status !== "APPROVED") {
      return NextResponse.json({ error: "Choose an available guide profile and an approved agency." }, { status: 400 });
    }
    if (guide.userId || (guide.agencyId && guide.agencyId !== agency.id)) {
      return NextResponse.json({ error: "This guide profile is already linked or assigned to another agency." }, { status: 409 });
    }
    if (existingUser && existingUser.accountType !== "GUIDE") {
      return NextResponse.json({ error: "The invited email already belongs to an account that is not a tour guide." }, { status: 409 });
    }
    if (existingUser) {
      const linkedProfile = await prisma.guideProfile.findUnique({ where: { userId: existingUser.id }, select: { id: true } });
      if (linkedProfile && linkedProfile.id !== guide.id) {
        return NextResponse.json({ error: "This account is already linked to another guide profile." }, { status: 409 });
      }
    }

    const rawToken = randomToken();
    const now = new Date();
    const invitation = await prisma.$transaction(async (tx) => {
      await tx.guideInvitation.updateMany({
        where: { guideId, acceptedAt: null, expiresAt: { gt: now } },
        data: { expiresAt: now },
      });
      return tx.guideInvitation.create({
        data: {
          guideId,
          agencyId,
          email,
          tokenHash: hashToken(rawToken),
          expiresAt: new Date(now.getTime() + 7 * 24 * 60 * 60_000),
          createdByUserId: session.id,
        },
      });
    });

    try {
      const baseUrl = process.env.APP_URL?.trim() || new URL(request.url).origin;
      const inviteUrl = new URL("/guide-invitations/accept", baseUrl);
      inviteUrl.searchParams.set("token", rawToken);
      await sendGuideInvitationEmail({ to: email, inviteUrl: inviteUrl.toString(), guideName: guide.name, agencyName: agency.name });
    } catch (emailError) {
      await prisma.guideInvitation.update({ where: { id: invitation.id }, data: { expiresAt: now } });
      console.error("[guide-invitations] Invitation email could not be delivered.", emailError);
      return NextResponse.json({ error: "The invitation could not be emailed. Check the email provider configuration and try again." }, { status: 503 });
    }

    return NextResponse.json({ ok: true, message: `Invitation sent to ${email}. It expires in 7 days.` }, { status: 201 });
  } catch (error) {
    return errorResponse(error);
  }
}

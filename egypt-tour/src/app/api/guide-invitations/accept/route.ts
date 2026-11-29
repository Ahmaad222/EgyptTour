import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getSession, ensureVerified, hashToken } from "@/lib/auth";
import { errorResponse } from "@/lib/http";
import { assertSameOrigin } from "@/lib/security";

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    const session = await getSession();
    if (!session) throw new Error("Unauthorized");
    ensureVerified(session);
    const { token } = z.object({ token: z.string().min(32).max(256) }).parse(await request.json());
    const now = new Date();
    const invitation = await prisma.guideInvitation.findUnique({
      where: { tokenHash: hashToken(token) },
      include: { guide: { include: { agency: true } } },
    });
    if (!invitation || invitation.acceptedAt || invitation.expiresAt <= now) throw new Error("This guide invitation is invalid, expired or already used.");
    if (invitation.email.toLowerCase() !== session.email.toLowerCase()) throw new Error("Sign in with the email address that received this invitation.");
    if (invitation.guide.agencyId !== invitation.agencyId) throw new Error("The invitation does not match its provider.");
    if (invitation.guide.userId && invitation.guide.userId !== session.id) throw new Error("This guide profile is already linked to another account.");

    await prisma.$transaction(async (tx) => {
      const linked = await tx.guideProfile.updateMany({
        where: { id: invitation.guideId, userId: null },
        data: { userId: session.id },
      });
      if (linked.count !== 1) throw new Error("This guide profile has already been linked to an account.");
      const claimed = await tx.guideInvitation.updateMany({
        where: { id: invitation.id, acceptedAt: null, expiresAt: { gt: now } },
        data: { acceptedAt: now, acceptedByUserId: session.id },
      });
      if (claimed.count !== 1) throw new Error("This invitation was already accepted or has expired.");
      await tx.auditLog.create({
        data: {
          actorUserId: session.id,
          action: "GUIDE_INVITATION_ACCEPTED",
          entityType: "GuideProfile",
          entityId: invitation.guideId,
          agencyId: invitation.agencyId,
          metadata: { invitationId: invitation.id },
        },
      });
    });
    return NextResponse.json({ ok: true, guideId: invitation.guideId, message: "Your guide profile is now linked to your Egypt Tour account." });
  } catch (error) {
    return errorResponse(error);
  }
}

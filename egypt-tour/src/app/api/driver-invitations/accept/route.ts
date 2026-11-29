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
    const invitation = await prisma.driverInvitation.findUnique({ where: { tokenHash: hashToken(token) }, include: { driver: true } });
    if (!invitation || invitation.acceptedAt || invitation.expiresAt <= now) throw new Error("This driver invitation is invalid, expired or already used.");
    if (invitation.email.toLowerCase() !== session.email.toLowerCase()) throw new Error("Sign in with the email address that received this invitation.");
    if (invitation.driver.agencyId !== invitation.agencyId || (invitation.driver.userId && invitation.driver.userId !== session.id)) throw new Error("This driver profile cannot be linked to your account.");
    await prisma.$transaction(async (tx) => {
      const linked = await tx.driverProfile.updateMany({ where: { id: invitation.driverId, userId: null }, data: { userId: session.id } });
      if (linked.count !== 1) throw new Error("This driver profile has already been linked to an account.");
      const claimed = await tx.driverInvitation.updateMany({ where: { id: invitation.id, acceptedAt: null, expiresAt: { gt: now } }, data: { acceptedAt: now, acceptedByUserId: session.id } });
      if (claimed.count !== 1) throw new Error("This invitation was already accepted or has expired.");
      await tx.auditLog.create({ data: { actorUserId: session.id, action: "DRIVER_INVITATION_ACCEPTED", entityType: "DriverProfile", entityId: invitation.driverId, agencyId: invitation.agencyId, metadata: { invitationId: invitation.id } } });
    });
    return NextResponse.json({ ok: true, driverId: invitation.driverId, message: "Your driver profile is now linked to your Egypt Tour account." });
  } catch (error) { return errorResponse(error); }
}

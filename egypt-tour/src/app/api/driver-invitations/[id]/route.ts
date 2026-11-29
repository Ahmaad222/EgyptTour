import { NextResponse } from "next/server";
import { getSession, ensureVerified } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { errorResponse } from "@/lib/http";
import { assertSameOrigin } from "@/lib/security";

export async function DELETE(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    assertSameOrigin(request);
    const session = await getSession();
    if (!session) throw new Error("Unauthorized");
    ensureVerified(session);
    const { id } = await context.params;
    const invitation = await prisma.driverInvitation.findUnique({ where: { id } });
    if (!invitation) throw new Error("Invitation not found.");
    const owner = session.memberships.some((member) => member.agencyId === invitation.agencyId && member.role === "OWNER");
    if (session.platformRole !== "SUPER_ADMIN" && !owner) throw new Error("Only the provider owner or platform administrator can revoke this invitation.");
    if (invitation.acceptedAt) throw new Error("An accepted driver invitation cannot be revoked.");
    const now = new Date();
    const changed = await prisma.$transaction(async (tx) => {
      const updated = await tx.driverInvitation.updateMany({ where: { id, acceptedAt: null, expiresAt: { gt: now } }, data: { expiresAt: now } });
      if (updated.count !== 1) throw new Error("This invitation is already expired or revoked.");
      await tx.auditLog.create({ data: { actorUserId: session.id, action: "DRIVER_INVITATION_REVOKED", entityType: "DriverInvitation", entityId: id, agencyId: invitation.agencyId } });
      return updated.count;
    });
    return NextResponse.json({ ok: changed === 1 });
  } catch (error) { return errorResponse(error); }
}

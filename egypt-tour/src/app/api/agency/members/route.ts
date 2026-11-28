import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getSession, ensureVerified } from "@/lib/auth";
import { errorResponse } from "@/lib/http";
import { assertSameOrigin } from "@/lib/security";
export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    const session = await getSession(); if (!session) throw new Error("Unauthorized"); ensureVerified(session);
    const { agencyId, email } = z.object({ agencyId: z.string(), email: z.string().trim().pipe(z.email()).transform((value) => value.toLowerCase()) }).parse(await request.json());
    if (!session.memberships.some((m) => m.agencyId === agencyId && m.role === "OWNER")) throw new Error("Forbidden");
    const user = await prisma.user.findUnique({ where: { email: email.toLowerCase() } }); if (!user) throw new Error("This user must register before they can be invited.");
    const member = await prisma.$transaction(async (tx) => {
      const created = await tx.agencyMember.create({ data: { userId: user.id, agencyId, role: "STAFF" } });
      await tx.auditLog.create({ data: { actorUserId: session.id, action: "AGENCY_STAFF_ADDED", entityType: "AgencyMember", entityId: created.id, agencyId, metadata: { targetUserId: user.id, role: "STAFF" } } });
      return created;
    });
    return NextResponse.json({ member }, { status: 201 });
  } catch (error) { return errorResponse(error); }
}
export async function DELETE(request: Request) {
  try {
    assertSameOrigin(request);
    const session = await getSession(); if (!session) throw new Error("Unauthorized"); ensureVerified(session);
    const { agencyId, userId } = z.object({ agencyId: z.string(), userId: z.string() }).parse(await request.json());
    if (!session.memberships.some((m) => m.agencyId === agencyId && m.role === "OWNER") || userId === session.id) throw new Error("Forbidden");
    await prisma.$transaction(async (tx) => {
      const target = await tx.agencyMember.findUnique({ where: { userId_agencyId: { userId, agencyId } } });
      if (!target || target.role !== "STAFF") throw new Error("Only agency staff can be removed.");
      await tx.agencyMember.delete({ where: { id: target.id } });
      await tx.auditLog.create({ data: { actorUserId: session.id, action: "AGENCY_STAFF_REMOVED", entityType: "AgencyMember", entityId: target.id, agencyId, metadata: { targetUserId: userId, role: target.role } } });
    });
    return NextResponse.json({ ok: true });
  } catch (error) { return errorResponse(error); }
}

import { NextResponse } from "next/server";
import { z } from "zod";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { errorResponse } from "@/lib/http";
import { assertSameOrigin } from "@/lib/security";
export async function PATCH(request: Request, context: { params: Promise<{ kind: string; id: string }> }) {
  try {
    assertSameOrigin(request);
    const session = await getSession(); if (!session) throw new Error("Unauthorized"); if (session.platformRole !== "SUPER_ADMIN") throw new Error("Forbidden");
    const { kind, id } = await context.params;
    const { status, reason } = z.object({ status: z.string(), reason: z.string().optional() }).parse(await request.json());
    const result = await prisma.$transaction(async (tx) => {
      let entityType: string; let agencyId: string | undefined;
      if (kind === "agencies" && ["APPROVED", "REJECTED", "SUSPENDED"].includes(status)) {
        const agency = await tx.agency.update({ where: { id }, data: { status: status as "APPROVED" | "REJECTED" | "SUSPENDED", approvedAt: status === "APPROVED" ? new Date() : null } }); entityType = "Agency"; agencyId = agency.id;
      } else if (kind === "guides" && ["APPROVED", "REJECTED", "SUSPENDED"].includes(status)) {
        const guide = await tx.guideProfile.update({ where: { id }, data: { status: status as "APPROVED" | "REJECTED" | "SUSPENDED" } }); entityType = "GuideProfile"; agencyId = guide.agencyId;
      } else if (kind === "tours" && ["ACTIVE", "INACTIVE"].includes(status)) {
        const tour = await tx.tour.update({ where: { id }, data: { isActive: status === "ACTIVE", isPrivate: true } }); entityType = "Tour"; agencyId = tour.agencyId;
      } else if (kind === "users" && ["ACTIVE", "SUSPENDED"].includes(status)) {
        if (id === session.id) throw new Error("You cannot deactivate your own account.");
        await tx.user.update({ where: { id }, data: { isActive: status === "ACTIVE" } }); entityType = "User";
      } else throw new Error("Unsupported administrative change.");
      await tx.auditLog.create({ data: { actorUserId: session.id, action: `${entityType.toUpperCase()}_${status}`, entityType, entityId: id, agencyId, reason } });
      return { entityType, status };
    });
    return NextResponse.json({ ok: true, ...result });
  } catch (error) { return errorResponse(error); }
}

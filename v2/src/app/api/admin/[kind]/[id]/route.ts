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
        const currentGuide = await tx.guideProfile.findUnique({
          where: { id },
          select: { id: true, userId: true, agencyId: true, bio: true, documents: { select: { type: true } } },
        });
        if (!currentGuide) throw new Error("Guide profile not found.");
        if (status === "APPROVED" && currentGuide.userId && (currentGuide.bio.trim().length < 40 || !currentGuide.documents.some((document) => document.type === "CV"))) {
          throw new Error("An independent guide must complete the professional bio and upload a PDF CV before approval.");
        }
        await tx.guideProfile.update({ where: { id }, data: { status: status as "APPROVED" | "REJECTED" | "SUSPENDED" } });
        entityType = "GuideProfile";
        agencyId = currentGuide.agencyId ?? undefined;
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

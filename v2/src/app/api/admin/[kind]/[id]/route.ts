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
      } else if (kind === "drivers" && ["APPROVED", "REJECTED", "SUSPENDED"].includes(status)) {
        const current = await tx.driverProfile.findUnique({ where: { id }, include: { agency: true } });
        if (!current) throw new Error("Driver profile not found.");
        if (status === "APPROVED" && current.agency.status !== "APPROVED") throw new Error("Approve the agency before approving its drivers.");
        await tx.driverProfile.update({ where: { id }, data: { status: status as "APPROVED" | "REJECTED" | "SUSPENDED" } });
        entityType = "DriverProfile"; agencyId = current.agencyId;
      } else if (kind === "vehicles" && ["APPROVED", "REJECTED", "SUSPENDED"].includes(status)) {
        const current = await tx.vehicle.findUnique({ where: { id }, include: { agency: true, driverProfile: true, guideProfile: true } });
        if (!current) throw new Error("Vehicle not found.");
        if (status === "APPROVED" && (current.agency.status !== "APPROVED" ||
          (current.driverId && current.driverProfile?.status !== "APPROVED") ||
          (current.guideId && current.guideProfile?.status !== "APPROVED"))) {
          throw new Error("Approve the agency and assigned driver/guide before approving this vehicle.");
        }
        await tx.vehicle.update({ where: { id }, data: { status: status as "APPROVED" | "REJECTED" | "SUSPENDED" } });
        entityType = "Vehicle"; agencyId = current.agencyId;
      } else if (kind === "transport-offerings" && ["APPROVED", "REJECTED", "SUSPENDED"].includes(status)) {
        const current = await tx.transportOffering.findUnique({ where: { id }, include: { agency: true, vehicle: true, driverProfile: true, guideProfile: true } });
        if (!current) throw new Error("Transport offer not found.");
        if (status === "APPROVED" && (current.agency.status !== "APPROVED" || current.vehicle.status !== "APPROVED" ||
          (current.driverId && current.driverProfile?.status !== "APPROVED") || (current.guideId && current.guideProfile?.status !== "APPROVED"))) {
          throw new Error("Approve the agency, vehicle and assigned driver/guide before publishing this transport offer.");
        }
        await tx.transportOffering.update({ where: { id }, data: { status: status as "APPROVED" | "REJECTED" | "SUSPENDED", isActive: status === "APPROVED" } });
        entityType = "TransportOffering"; agencyId = current.agencyId;
      } else if (kind === "reviews" && ["APPROVED", "HIDDEN"].includes(status)) {
        const review = await tx.guideReview.update({ where: { id }, data: { status }, select: { id: true, guide: { select: { agencyId: true } } } });
        entityType = "GuideReview"; agencyId = review.guide.agencyId ?? undefined;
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

import { NextResponse } from "next/server";
import { z } from "zod";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { errorResponse } from "@/lib/http";
import { assertSameOrigin } from "@/lib/security";

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    assertSameOrigin(request);
    const session = await getSession();
    if (!session || session.platformRole !== "SUPER_ADMIN") throw new Error("Forbidden");
    const { id } = await context.params;
    const { status } = z.object({ status: z.enum(["PENDING", "APPROVED", "REJECTED", "SUSPENDED"]) }).parse(await request.json());
    const current = await prisma.vehicle.findUnique({ where: { id }, include: { documents: { select: { type: true } } } });
    if (!current) throw new Error("Not found");
    if (status === "APPROVED") {
      if (!current.documents.some((document) => document.type === "VEHICLE_REGISTRATION")) throw new Error("Upload a vehicle registration document before approving this vehicle.");
      const agency = await prisma.agency.findUnique({ where: { id: current.agencyId }, select: { status: true } });
      if (agency?.status !== "APPROVED") throw new Error("Approve the provider before approving its vehicle.");
      if (current.driverId) {
        const driver = await prisma.driverProfile.findUnique({ where: { id: current.driverId }, select: { status: true } });
        if (driver?.status !== "APPROVED") throw new Error("Approve the driver before approving the vehicle.");
      }
      if (current.guideId) {
        const guide = await prisma.guideProfile.findUnique({ where: { id: current.guideId }, select: { status: true } });
        if (guide?.status !== "APPROVED") throw new Error("Approve the guide before approving the vehicle.");
      }
    }
    const vehicle = await prisma.$transaction(async (tx) => {
      const updated = await tx.vehicle.update({ where: { id }, data: { status } });
      await tx.auditLog.create({ data: { actorUserId: session.id, action: "ADMIN_VEHICLE_STATUS_CHANGED", entityType: "Vehicle", entityId: id, agencyId: current.agencyId, metadata: { status } } });
      return updated;
    });
    return NextResponse.json({ vehicle });
  } catch (error) { return errorResponse(error); }
}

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
    const { status, isActive } = z.object({
      status: z.enum(["PENDING", "APPROVED", "REJECTED", "SUSPENDED"]).optional(),
      isActive: z.boolean().optional(),
    }).refine((value) => value.status !== undefined || value.isActive !== undefined).parse(await request.json());
    const current = await prisma.transportOffering.findUnique({ where: { id }, include: { agency: true, vehicle: true, driver: true, guide: true } });
    if (!current) throw new Error("Not found");
    if (status === "APPROVED" || isActive === true) {
      if (current.agency.status !== "APPROVED" || current.vehicle.status !== "APPROVED") throw new Error("The provider and vehicle must be approved before publishing this service.");
      if (current.driver && current.driver.status !== "APPROVED") throw new Error("The driver must be approved before publishing this service.");
      if (current.guide && current.guide.status !== "APPROVED") throw new Error("The guide must be approved before publishing this service.");
    }
    const offering = await prisma.$transaction(async (tx) => {
      const updated = await tx.transportOffering.update({ where: { id }, data: { ...(status ? { status } : {}), ...(isActive !== undefined ? { isActive } : {}) } });
      await tx.auditLog.create({ data: { actorUserId: session.id, action: "ADMIN_TRANSPORT_OFFERING_UPDATED", entityType: "TransportOffering", entityId: id, agencyId: current.agencyId, metadata: { status, isActive } } });
      return updated;
    });
    return NextResponse.json({ offering });
  } catch (error) { return errorResponse(error); }
}

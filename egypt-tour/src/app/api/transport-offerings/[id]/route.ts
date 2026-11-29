import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getSession, ensureVerified } from "@/lib/auth";
import { errorResponse } from "@/lib/http";
import { assertSameOrigin } from "@/lib/security";

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    assertSameOrigin(request);
    const session = await getSession();
    if (!session) throw new Error("Unauthorized");
    ensureVerified(session);
    const { id } = await context.params;
    const current = await prisma.transportOffering.findUnique({ where: { id }, include: { driver: true, guide: true, vehicle: true } });
    if (!current) throw new Error("Not found");
    const admin = session.platformRole === "SUPER_ADMIN";
    const member = session.memberships.some((item) => item.agencyId === current.agencyId && ["OWNER", "STAFF"].includes(item.role));
    const self = current.mode === "DRIVER_ONLY"
      ? current.driver?.userId === session.id
      : current.mode === "GUIDE_AS_DRIVER"
        ? current.guide?.userId === session.id
        : false;
    if (!admin && !member && !self) throw new Error("Forbidden");
    const data = z.object({
      title: z.string().trim().min(3).max(120),
      description: z.string().trim().min(20).max(2000),
      city: z.string().trim().min(2).max(100),
      destinations: z.array(z.string().trim().min(2)).max(30),
      pricingModel: z.enum(["PER_TRIP", "PER_HOUR", "PER_DAY"]),
      price: z.coerce.number().positive().max(100000),
      maxPassengers: z.coerce.number().int().min(1).max(100),
      maxLuggage: z.coerce.number().int().min(0).max(100),
      isActive: z.boolean(),
    }).parse(await request.json());
    if (data.maxPassengers > current.vehicle.passengerCapacity || data.maxLuggage > current.vehicle.luggageCapacity) throw new Error("The listing capacity cannot exceed the approved vehicle capacity.");
    const offering = await prisma.$transaction(async (tx) => {
      const updated = await tx.transportOffering.update({
        where: { id },
        data: { ...data, destinations: [...new Set(data.destinations)], status: admin ? current.status : "PENDING" },
      });
      await tx.auditLog.create({ data: { actorUserId: session.id, action: admin ? "ADMIN_TRANSPORT_OFFERING_EDITED" : "TRANSPORT_OFFERING_EDITED", entityType: "TransportOffering", entityId: id, agencyId: current.agencyId } });
      return updated;
    });
    return NextResponse.json({ offering });
  } catch (error) { return errorResponse(error); }
}

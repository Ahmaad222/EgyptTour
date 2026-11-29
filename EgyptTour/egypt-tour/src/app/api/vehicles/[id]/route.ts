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
    const current = await prisma.vehicle.findUnique({ where: { id }, include: { driver: true, guide: true } });
    if (!current) throw new Error("Not found");
    const admin = session.platformRole === "SUPER_ADMIN";
    const member = session.memberships.some((item) => item.agencyId === current.agencyId && ["OWNER", "STAFF"].includes(item.role));
    const self = current.driver?.userId === session.id || current.guide?.userId === session.id;
    if (!admin && !member && !self) throw new Error("Forbidden");
    const data = z.object({
      type: z.enum(["SEDAN", "SUV", "VAN", "MINIBUS", "BUS", "LUXURY"]),
      make: z.string().trim().min(2).max(60),
      model: z.string().trim().min(1).max(60),
      year: z.coerce.number().int().min(1990).max(2035).optional(),
      color: z.string().trim().max(40).optional(),
      passengerCapacity: z.coerce.number().int().min(1).max(100),
      luggageCapacity: z.coerce.number().int().min(0).max(100),
      amenities: z.array(z.string().trim().min(2)).max(20).default([]),
      description: z.string().trim().max(1000).optional(),
    }).parse(await request.json());
    const vehicle = await prisma.$transaction(async (tx) => {
      const updated = await tx.vehicle.update({ where: { id }, data: { ...data, amenities: [...new Set(data.amenities)], status: admin ? current.status : "PENDING" } });
      await tx.auditLog.create({ data: { actorUserId: session.id, action: admin ? "ADMIN_VEHICLE_UPDATED" : "VEHICLE_UPDATED", entityType: "Vehicle", entityId: id, agencyId: current.agencyId } });
      return updated;
    });
    return NextResponse.json({ vehicle });
  } catch (error) { return errorResponse(error); }
}

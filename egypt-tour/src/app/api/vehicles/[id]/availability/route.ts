import { NextResponse } from "next/server";
import { z } from "zod";
import { getSession, ensureVerified } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { errorResponse } from "@/lib/http";
import { assertSameOrigin } from "@/lib/security";

export async function PUT(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    assertSameOrigin(request);
    const session = await getSession();
    if (!session) throw new Error("Unauthorized");
    ensureVerified(session);
    const { id } = await context.params;
    const vehicle = await prisma.vehicle.findUnique({ where: { id }, include: { driver: true, guide: true } });
    if (!vehicle) throw new Error("Not found");
    const member = session.memberships.some((item) => item.agencyId === vehicle.agencyId && ["OWNER", "STAFF"].includes(item.role));
    const self = vehicle.driver?.userId === session.id || vehicle.guide?.userId === session.id;
    if (session.platformRole !== "SUPER_ADMIN" && !member && !self) throw new Error("Forbidden");
    const body = z.object({ blockedDates: z.array(z.object({ date: z.iso.date(), reason: z.string().max(500).optional() })).max(365) }).parse(await request.json());
    await prisma.$transaction(async (tx) => {
      const incoming = new Set(body.blockedDates.map((item) => item.date));
      const existing = await tx.vehicleBlockedDate.findMany({ where: { vehicleId: id } });
      for (const item of existing) if (!incoming.has(item.date.toISOString().slice(0, 10))) await tx.vehicleBlockedDate.delete({ where: { id: item.id } });
      for (const item of body.blockedDates) await tx.vehicleBlockedDate.upsert({
        where: { vehicleId_date: { vehicleId: id, date: new Date(`${item.date}T00:00:00.000Z`) } },
        update: { reason: item.reason },
        create: { vehicleId: id, date: new Date(`${item.date}T00:00:00.000Z`), reason: item.reason },
      });
      await tx.auditLog.create({ data: { actorUserId: session.id, action: "VEHICLE_AVAILABILITY_UPDATED", entityType: "Vehicle", entityId: id, agencyId: vehicle.agencyId } });
    });
    return NextResponse.json({ ok: true });
  } catch (error) { return errorResponse(error); }
}

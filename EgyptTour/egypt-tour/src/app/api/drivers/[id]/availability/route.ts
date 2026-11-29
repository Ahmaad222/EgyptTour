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
    const driver = await prisma.driverProfile.findUnique({ where: { id } });
    if (!driver) throw new Error("Not found");
    const member = session.memberships.some((item) => item.agencyId === driver.agencyId && ["OWNER", "STAFF"].includes(item.role));
    if (session.platformRole !== "SUPER_ADMIN" && !member && driver.userId !== session.id) throw new Error("Forbidden");
    const body = z.object({
      workingDays: z.array(z.number().int().min(0).max(6)).max(7),
      blockedDates: z.array(z.object({ date: z.iso.date(), reason: z.string().max(500).optional() })).max(365),
    }).parse(await request.json());
    await prisma.$transaction(async (tx) => {
      await tx.driverWorkingDay.deleteMany({ where: { driverId: id } });
      if (body.workingDays.length) await tx.driverWorkingDay.createMany({ data: [...new Set(body.workingDays)].map((weekday) => ({ driverId: id, weekday })) });
      const incoming = new Set(body.blockedDates.map((item) => item.date));
      const existing = await tx.driverBlockedDate.findMany({ where: { driverId: id } });
      for (const item of existing) if (!incoming.has(item.date.toISOString().slice(0, 10))) await tx.driverBlockedDate.delete({ where: { id: item.id } });
      for (const item of body.blockedDates) await tx.driverBlockedDate.upsert({
        where: { driverId_date: { driverId: id, date: new Date(`${item.date}T00:00:00.000Z`) } },
        update: { reason: item.reason },
        create: { driverId: id, date: new Date(`${item.date}T00:00:00.000Z`), reason: item.reason },
      });
      await tx.auditLog.create({ data: { actorUserId: session.id, action: "DRIVER_AVAILABILITY_UPDATED", entityType: "DriverProfile", entityId: id, agencyId: driver.agencyId } });
    });
    return NextResponse.json({ ok: true });
  } catch (error) { return errorResponse(error); }
}

import { NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getSession, ensureVerified } from "@/lib/auth";
import { assertSameOrigin } from "@/lib/security";
import { errorResponse } from "@/lib/http";

function canManage(session: NonNullable<Awaited<ReturnType<typeof getSession>>>, agencyId: string) {
  return session.platformRole === "SUPER_ADMIN" || session.memberships.some((m) => m.agencyId === agencyId && ["OWNER", "STAFF"].includes(m.role));
}

export async function GET(request: Request) {
  try {
    const session = await getSession();
    if (!session) throw new Error("Unauthorized");
    ensureVerified(session);
    const agencyId = new URL(request.url).searchParams.get("agencyId");
    if (!agencyId || !canManage(session, agencyId)) throw new Error("Forbidden");
    const vehicles = await prisma.vehicle.findMany({ where: { agencyId }, include: { driverProfile: true, guideProfile: true, transportOfferings: true }, orderBy: { createdAt: "desc" } });
    return NextResponse.json({ vehicles });
  } catch (error) { return errorResponse(error); }
}

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    const session = await getSession();
    if (!session) throw new Error("Unauthorized");
    ensureVerified(session);
    const input = z.object({
      agencyId: z.string().min(1), driverId: z.string().optional().nullable(), guideId: z.string().optional().nullable(),
      type: z.enum(["SEDAN","SUV","VAN","MINIBUS","BUS","LUXURY"]),
      make: z.string().trim().min(1).max(80), model: z.string().trim().min(1).max(80),
      year: z.coerce.number().int().min(1980).max(new Date().getFullYear() + 1).optional(),
      color: z.string().max(40).optional(), passengerCapacity: z.coerce.number().int().min(1).max(100),
      luggageCapacity: z.coerce.number().int().min(0).max(100), amenities: z.array(z.string().max(50)).max(30).default([]),
      description: z.string().max(1000).optional(),
    }).parse(await request.json());
    if (!canManage(session, input.agencyId)) throw new Error("Forbidden");
    if (Boolean(input.driverId) === Boolean(input.guideId)) throw new Error("Assign the vehicle to exactly one approved driver or guide profile.");
    if (input.driverId && !await prisma.driverProfile.count({ where: { id: input.driverId, agencyId: input.agencyId } })) throw new Error("Driver does not belong to this agency.");
    if (input.guideId && !await prisma.guideProfile.count({ where: { id: input.guideId, agencyId: input.agencyId } })) throw new Error("Guide does not belong to this agency.");
    const vehicle = await prisma.vehicle.create({ data: { id: randomUUID(), ...input, status: "PENDING", updatedAt: new Date() } });
    await prisma.auditLog.create({ data: { actorUserId: session.id, action: "VEHICLE_CREATED", entityType: "Vehicle", entityId: vehicle.id, agencyId: input.agencyId } });
    return NextResponse.json({ vehicle, message: "Vehicle submitted for platform review." }, { status: 201 });
  } catch (error) { return errorResponse(error); }
}

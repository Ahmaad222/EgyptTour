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
    const drivers = await prisma.driverProfile.findMany({
      where: { agencyId }, include: { vehicles: true, transportOfferings: true, driverWorkingDays: true, driverBlockedDates: true },
      orderBy: { createdAt: "desc" },
    });
    return NextResponse.json({ drivers });
  } catch (error) { return errorResponse(error); }
}

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    const session = await getSession();
    if (!session) throw new Error("Unauthorized");
    ensureVerified(session);
    const input = z.object({
      agencyId: z.string().min(1), name: z.string().trim().min(2).max(120),
      bio: z.string().trim().min(40).max(3000), yearsExperience: z.coerce.number().int().min(0).max(60),
      licenseNumber: z.string().trim().min(4).max(100),
      languages: z.array(z.string().trim().min(2).max(40)).min(1).max(12),
      cities: z.array(z.string().trim().min(2).max(80)).min(1).max(20),
    }).parse(await request.json());
    if (!canManage(session, input.agencyId)) throw new Error("Forbidden");
    const agency = await prisma.agency.findUnique({ where: { id: input.agencyId }, select: { id: true } });
    if (!agency) throw new Error("Agency not found.");
    const driver = await prisma.driverProfile.create({ data: { id: randomUUID(), ...input, status: "PENDING", updatedAt: new Date() } });
    await prisma.auditLog.create({ data: { actorUserId: session.id, action: "DRIVER_PROFILE_CREATED", entityType: "DriverProfile", entityId: driver.id, agencyId: input.agencyId } });
    return NextResponse.json({ driver, message: "Driver profile submitted for platform review." }, { status: 201 });
  } catch (error) { return errorResponse(error); }
}

import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getSession, ensureVerified } from "@/lib/auth";
import { errorResponse } from "@/lib/http";
import { assertSameOrigin } from "@/lib/security";
export async function GET(request: Request) {
  try {
    const session = await getSession(); if (!session) throw new Error("Unauthorized"); ensureVerified(session);
    const requestUrl = new URL(request.url);
    const requestedAgencyId = requestUrl.searchParams.get("agencyId");
    const agencyIds = session.memberships.map((m) => m.agencyId);
    if (!requestedAgencyId) throw new Error("Select an agency workspace you belong to.");
    if (session.platformRole !== "SUPER_ADMIN" && !agencyIds.includes(requestedAgencyId)) throw new Error("Forbidden");
    const agencies = await prisma.agency.findMany({ where: { id: requestedAgencyId }, include: { members: { include: { user: { select: { id: true, name: true, email: true } } } }, guides: { include: { workingDays: true, blockedDates: true }, take: 100 }, driverProfiles: { include: { driverWorkingDays: true, driverBlockedDates: true, vehicles: true, transportOfferings: true }, take: 100 }, vehicles: { include: { driverProfile: { select: { id: true, name: true } }, guideProfile: { select: { id: true, name: true } } }, take: 100 }, transportOfferings: { include: { vehicle: true, driverProfile: true, guideProfile: true }, take: 100 }, tours: { take: 100 }, bookings: { include: { guide: { select: { id: true, name: true } }, tourist: { select: { id: true, name: true, email: true } }, tour: { select: { id: true, name: true } }, transportSegments: { include: { transportOffering: { include: { vehicle: true, driverProfile: true, guideProfile: true } } } }, review: true, payments: { select: { id: true, provider: true, status: true, amount: true, platformCommissionAmount: true, providerNetAmount: true, createdAt: true, paidAt: true }, orderBy: { createdAt: "desc" } } }, orderBy: { createdAt: "desc" }, take: 100 }, documents: { select: { id: true, type: true, fileName: true, sizeBytes: true, createdAt: true } } } });
    return NextResponse.json({ agencies });
  } catch (error) { return errorResponse(error); }
}
export async function PATCH(request: Request) {
  try {
    assertSameOrigin(request);
    const session = await getSession(); if (!session) throw new Error("Unauthorized"); ensureVerified(session);
    const data = z.object({ agencyId: z.string(), name: z.string().min(2), description: z.string().max(2000).optional(), phone: z.string().min(5), address: z.string().min(3), city: z.string().min(2) }).parse(await request.json());
    if (session.platformRole !== "SUPER_ADMIN" && !session.memberships.some((m) => m.agencyId === data.agencyId && m.role === "OWNER")) throw new Error("Forbidden");
    const agency = await prisma.$transaction(async (tx) => {
      const updated = await tx.agency.update({ where: { id: data.agencyId }, data: { name: data.name, description: data.description, phone: data.phone, address: data.address, city: data.city } });
      await tx.auditLog.create({ data: { actorUserId: session.id, action: session.platformRole === "SUPER_ADMIN" ? "ADMIN_AGENCY_PROFILE_UPDATED" : "AGENCY_PROFILE_UPDATED", entityType: "Agency", entityId: updated.id, agencyId: updated.id } });
      return updated;
    });
    return NextResponse.json({ agency });
  } catch (error) { return errorResponse(error); }
}

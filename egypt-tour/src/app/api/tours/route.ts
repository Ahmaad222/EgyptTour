import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getSession, ensureVerified } from "@/lib/auth";
import { errorResponse, slugify } from "@/lib/http";
import { assertSameOrigin } from "@/lib/security";
export async function GET(request: Request) {
  try {
    const url = new URL(request.url); const city = url.searchParams.get("city");
    const tours = await prisma.tour.findMany({ where: { isActive: true, agency: { status: "APPROVED" }, ...(city ? { city } : {}) }, include: { agency: { select: { id: true, name: true } } }, orderBy: { name: "asc" } });
    return NextResponse.json({ tours });
  } catch (error) { return errorResponse(error); }
}
export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    const session = await getSession(); if (!session) throw new Error("Unauthorized"); ensureVerified(session);
    const data = z.object({ agencyId: z.string().optional(), city: z.string().min(2), kind: z.enum(["TOUR", "CRUISE"]), name: z.string().min(2), description: z.string().min(5), price: z.coerce.number().nonnegative(), duration: z.string().min(2), durationDays: z.coerce.number().int().min(1).max(60).default(1), currency: z.literal("USD").default("USD") }).parse(await request.json());
    const agencyId = data.agencyId; const member = session.memberships.find((m) => m.agencyId === agencyId);
    if (!agencyId || (session.platformRole !== "SUPER_ADMIN" && !member)) throw new Error("Forbidden");
    if (member && !["OWNER", "STAFF"].includes(member.role)) throw new Error("Forbidden");
    const tour = await prisma.$transaction(async (tx) => {
      const created = await tx.tour.create({ data: { ...data, agencyId, slug: `${slugify(data.name)}-${Math.random().toString(36).slice(2, 6)}` } });
      await tx.auditLog.create({ data: { actorUserId: session.id, action: session.platformRole === "SUPER_ADMIN" ? "ADMIN_TOUR_CREATED" : "AGENCY_TOUR_CREATED", entityType: "Tour", entityId: created.id, agencyId } });
      return created;
    });
    return NextResponse.json({ tour }, { status: 201 });
  } catch (error) { return errorResponse(error); }
}

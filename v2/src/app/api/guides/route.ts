import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getSession, ensureVerified } from "@/lib/auth";
import { errorResponse } from "@/lib/http";
import { assertSameOrigin } from "@/lib/security";
const publicSelect = { id: true, name: true, bio: true, yearsExperience: true, languages: true, cities: true, pricePerDay: true, currency: true, status: true, agency: { select: { id: true, name: true, city: true, status: true } } } as const;
export async function GET(request: Request) {
  try {
    const url = new URL(request.url); const city = url.searchParams.get("city"); const language = url.searchParams.get("language");
    const guides = await prisma.guideProfile.findMany({ where: { status: "APPROVED", OR: [{ agency: { status: "APPROVED" } }, { agencyId: null }], ...(city ? { cities: { has: city } } : {}), ...(language ? { languages: { has: language } } : {}) }, select: publicSelect, orderBy: [{ agency: { name: "asc" } }, { name: "asc" }] });
    return NextResponse.json({ guides });
  } catch (error) { return errorResponse(error); }
}
export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    const session = await getSession(); if (!session) throw new Error("Unauthorized"); ensureVerified(session);
    const data = z.object({ name: z.string().min(2), bio: z.string().min(10), yearsExperience: z.coerce.number().int().min(0).max(70), languages: z.array(z.string()).min(1), cities: z.array(z.string()).min(1), pricePerDay: z.coerce.number().nonnegative(), workingDays: z.array(z.coerce.number().int().min(0).max(6)).min(1), currency: z.literal("USD").default("USD") }).parse(await request.json());
    const agencyId = new URL(request.url).searchParams.get("agencyId");
    const member = session.memberships.find((m) => m.agencyId === agencyId); if (session.platformRole !== "SUPER_ADMIN" && !member) throw new Error("Forbidden");
    if (!agencyId) throw new Error("Create an agency before adding guides.");
    if (session.platformRole !== "SUPER_ADMIN" && member?.role !== "OWNER" && member?.role !== "STAFF") throw new Error("Forbidden");
    const guide = await prisma.$transaction(async (tx) => {
      const created = await tx.guideProfile.create({ data: { agencyId, name: data.name, bio: data.bio, yearsExperience: data.yearsExperience, languages: data.languages, cities: data.cities, pricePerDay: data.pricePerDay, currency: data.currency, workingDays: { create: [...new Set(data.workingDays)].map((weekday) => ({ weekday })) } }, select: publicSelect });
      await tx.auditLog.create({ data: { actorUserId: session.id, action: session.platformRole === "SUPER_ADMIN" ? "ADMIN_GUIDE_CREATED" : "AGENCY_GUIDE_CREATED", entityType: "GuideProfile", entityId: created.id, agencyId } });
      return created;
    });
    return NextResponse.json({ guide }, { status: 201 });
  } catch (error) { return errorResponse(error); }
}

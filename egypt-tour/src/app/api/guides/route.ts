import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getSession, ensureVerified } from "@/lib/auth";
import { errorResponse } from "@/lib/http";
import { assertSameOrigin } from "@/lib/security";
const publicSelect = { id: true, name: true, bio: true, yearsExperience: true, languages: true, cities: true, pricePerDay: true, currency: true, status: true, agency: { select: { id: true, name: true, city: true, status: true } } } as const;
export async function GET(request: Request) {
  try {
    const params = new URL(request.url).searchParams;
    const city = params.get("city");
    const language = params.get("language");
    const dateValue = params.get("date");
    const minExperience = Number(params.get("minExperience") || 0);
    const maxDailyPrice = Number(params.get("maxDailyPrice") || 0);
    const sort = params.get("sort") || "recommended";
    const date = dateValue && /^\d{4}-\d{2}-\d{2}$/.test(dateValue) ? new Date(`${dateValue}T00:00:00.000Z`) : null;
    const where = {
      status: "APPROVED" as const,
      agency: { status: "APPROVED" as const },
      ...(city ? { cities: { has: city } } : {}),
      ...(language ? { languages: { has: language } } : {}),
      ...(minExperience > 0 ? { yearsExperience: { gte: minExperience } } : {}),
      ...(maxDailyPrice > 0 ? { pricePerDay: { lte: maxDailyPrice } } : {}),
      ...(date ? {
        workingDays: { some: { weekday: date.getUTCDay() } },
        blockedDates: { none: { date } },
      } : {}),
    };
    const orderBy = sort === "experience"
      ? [{ yearsExperience: "desc" as const }, { name: "asc" as const }]
      : sort === "price-low"
        ? [{ pricePerDay: "asc" as const }, { name: "asc" as const }]
        : sort === "price-high"
          ? [{ pricePerDay: "desc" as const }, { name: "asc" as const }]
          : [{ name: "asc" as const }];
    const guides = await prisma.guideProfile.findMany({ where, select: publicSelect, orderBy });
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

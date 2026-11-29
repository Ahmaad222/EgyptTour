import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getSession, ensureVerified } from "@/lib/auth";
import { assertGuideAvailable } from "@/lib/rules";
import { errorResponse } from "@/lib/http";
import { dateFromIso, isBeforeCairoDate } from "@/lib/dates";
import { assertSameOrigin } from "@/lib/security";
export async function GET() {
  try {
    const session = await getSession(); if (!session) throw new Error("Unauthorized"); ensureVerified(session);
    const requests = await prisma.guideRequest.findMany({ where: { touristId: session.id }, include: { suggestions: { select: { id: true, chosen: true, guide: { select: { id: true, name: true, pricePerDay: true, agency: { select: { name: true } } } }, booking: { select: { status: true } } } } }, orderBy: { createdAt: "desc" }, take: 100 });
    return NextResponse.json({ requests });
  } catch (error) { return errorResponse(error); }
}
export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    const session = await getSession(); if (!session) throw new Error("Unauthorized"); ensureVerified(session);
    const data = z.object({ city: z.string().min(2), language: z.string().min(2), startDate: z.iso.date(), endDate: z.iso.date(), groupSize: z.coerce.number().int().min(1).max(100), interests: z.string().min(2).max(2000) }).parse(await request.json());
    const startDate = dateFromIso(data.startDate); const endDate = dateFromIso(data.endDate);
    if (endDate < startDate || isBeforeCairoDate(data.startDate)) throw new Error("Choose a valid date range in the future.");
    const req = await prisma.guideRequest.create({ data: { ...data, touristId: session.id, startDate, endDate } });
    const guides = await prisma.guideProfile.findMany({ where: { status: "APPROVED", agency: { status: "APPROVED" }, cities: { has: data.city }, languages: { has: data.language } }, include: { workingDays: true, blockedDates: true } });
    const suggestions = [];
    for (const guide of guides) {
      try { await assertGuideAvailable(guide.id, startDate, endDate); suggestions.push({ requestId: req.id, guideId: guide.id }); } catch { /* deterministic eligibility filter */ }
    }
    if (suggestions.length) await prisma.guideSuggestion.createMany({ data: suggestions, skipDuplicates: true });
    await prisma.guideRequest.update({ where: { id: req.id }, data: { status: suggestions.length ? "SUGGESTED" : "OPEN" } });
    const result = await prisma.guideRequest.findUnique({
      where: { id: req.id },
      include: {
        suggestions: {
          include: {
            guide: { include: { agency: { select: { name: true } } } },
            booking: true,
          },
        },
      },
    });
    return NextResponse.json({ request: result }, { status: 201 });
  } catch (error) { return errorResponse(error); }
}

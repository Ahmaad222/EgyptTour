import { priceForParty } from "@/lib/catalog-price";
import { publicTourFilter } from "@/lib/public-catalog";
import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getSession, ensureVerified } from "@/lib/auth";
import { errorResponse } from "@/lib/http";
import { assertGuideAvailable, dayCount, calculatePrices } from "@/lib/rules";
import { dateFromIso, isBeforeCairoDate } from "@/lib/dates";
import { createBookingWithAudit } from "@/lib/booking-creation";

import { assertSameOrigin } from "@/lib/security";
export async function GET(request: Request) {
  try {
    const session = await getSession(); if (!session) throw new Error("Unauthorized"); ensureVerified(session);
    const url = new URL(request.url);
    const requestedAgencyId = url.searchParams.get("agencyId");
    const personalOnly = url.searchParams.get("scope") === "personal";
    if (requestedAgencyId && session.platformRole !== "SUPER_ADMIN" && !session.memberships.some((m) => m.agencyId === requestedAgencyId)) throw new Error("Forbidden");
    const membershipIds = requestedAgencyId ? [requestedAgencyId] : session.memberships.map((m) => m.agencyId);
    const where = session.platformRole === "SUPER_ADMIN" && !personalOnly ? {} : personalOnly || !membershipIds.length ? { touristId: session.id } : { OR: [{ touristId: session.id }, { agencyId: { in: membershipIds } }] };
    const bookings = await prisma.booking.findMany({ where, include: { guide: { select: { id: true, name: true } }, tour: { select: { id: true, name: true } }, agency: { select: { id: true, name: true } }, tourist: { select: { id: true, name: true, email: true } } }, orderBy: { createdAt: "desc" } });
    return NextResponse.json({ bookings });
  } catch (error) { return errorResponse(error); }
}

const createSchema = z.object({ guideId: z.string().min(1), tourId: z.string().optional().nullable(), startDate: z.iso.date(), endDate: z.iso.date(), groupSize: z.coerce.number().int().min(1).max(100), note: z.string().max(2000).optional(), currency: z.literal("USD").default("USD"), guideSuggestionId: z.string().optional() });
export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    const session = await getSession(); if (!session) throw new Error("Unauthorized"); ensureVerified(session);
    const input = createSchema.parse(await request.json());
    const start = dateFromIso(input.startDate); const end = dateFromIso(input.endDate);
    if (isBeforeCairoDate(input.startDate)) throw new Error("Past booking dates are not allowed.");
    if (end < start) throw new Error("End date must be the same as or after start date.");
    const guide = await prisma.guideProfile.findUnique({ where: { id: input.guideId }, include: { agency: { include: { members: { select: { userId: true } } } } } });
    if (!guide || !guide.agencyId || !guide.agency || guide.status !== "APPROVED" || guide.agency.status !== "APPROVED") {
      throw new Error("This guide is not available for public booking yet.");
    }
    const agency = guide.agency;
    const agencyId = guide.agencyId;
    const tour = input.tourId ? await prisma.tour.findFirst({ where: { ...publicTourFilter(), currency: "USD", id: input.tourId } }) : null;
    if (input.tourId && (!tour || !tour.isActive || tour.agencyId !== guide.agencyId)) throw new Error("The selected tour must be active and offered by the guide's agency.");
    if (input.guideSuggestionId) {
      const suggestion = await prisma.guideSuggestion.findUnique({ where: { id: input.guideSuggestionId }, include: { request: true } });
      if (!suggestion || suggestion.guideId !== guide.id || suggestion.request.touristId !== session.id || suggestion.request.startDate.getTime() !== start.getTime() || suggestion.request.endDate.getTime() !== end.getTime() || suggestion.request.status !== "CHOSEN") throw new Error("Invalid guide suggestion selection.");
    }
    await assertGuideAvailable(guide.id, start, end);
    const { guidePrice, tourPrice, estimatedPrice } = calculatePrices(guide.pricePerDay, tour?.price && tour.pricingModel ? priceForParty(tour.price, tour.pricingModel, input.groupSize) : 0, dayCount(start, end));
    const booking = await prisma.$transaction((tx) => createBookingWithAudit(tx, {
      touristId: session.id,
      guideId: guide.id,
      agencyId,
      tourId: tour?.id,
      guideSuggestionId: input.guideSuggestionId,
      tourLabel: tour?.name ?? `Private guide: ${guide.name}`,
      startDate: start,
      endDate: end,
      groupSize: input.groupSize,
      note: input.note,
      currency: "USD",
      guidePrice,
      tourPrice,
      estimatedPrice,
      status: "PENDING_AGENCY",
    }, {
      actorUserId: session.id,
      agencyId,
      guideId: guide.id,
      tourId: tour?.id,
      startDate: input.startDate,
      endDate: input.endDate,
      currency: "USD",
      estimatedPrice,
      source: input.guideSuggestionId ? "GUIDE_SUGGESTION" : "DIRECT",
      notifications: agency.members.map((member) => ({ userId: member.userId, title: "New booking request", body: `${guide.name}: ${input.startDate} to ${input.endDate}` })),
    }));
    return NextResponse.json({ booking }, { status: 201 });
  } catch (error) { return errorResponse(error); }
}

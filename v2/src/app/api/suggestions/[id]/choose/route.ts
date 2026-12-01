import { priceForParty } from "@/lib/catalog-price";
import { publicTourFilter } from "@/lib/public-catalog";
import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getSession, ensureVerified } from "@/lib/auth";
import { reservingBookingStatuses, availabilityFailure, calculatePrices, dayCount } from "@/lib/rules";
import { errorResponse } from "@/lib/http";
import { assertSameOrigin } from "@/lib/security";
import { createBookingWithAudit } from "@/lib/booking-creation";

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    assertSameOrigin(request);
    const session = await getSession();
    if (!session) throw new Error("Unauthorized");
    ensureVerified(session);
    const { id } = await context.params;
    const { tourId } = z.object({ tourId: z.string().optional() }).parse(await request.json());

    const booking = await prisma.$transaction(async (tx) => {
      const suggestion = await tx.guideSuggestion.findUnique({
        where: { id },
        include: { request: true, guide: { include: { agency: true, workingDays: true, blockedDates: true } } },
      });
      if (!suggestion || suggestion.request.touristId !== session.id) throw new Error("Not found");
      if (!["OPEN", "SUGGESTED"].includes(suggestion.request.status)) throw new Error("Conflict: This guide request is no longer eligible for selection.");
      if (!suggestion.guide.agencyId || !suggestion.guide.agency || suggestion.guide.status !== "APPROVED" || suggestion.guide.agency.status !== "APPROVED") {
        throw new Error("This guide is no longer available for booking.");
      }

      const claim = await tx.guideRequest.updateMany({
        where: { id: suggestion.requestId, touristId: session.id, status: { in: ["OPEN", "SUGGESTED"] } },
        data: { status: "CHOSEN" },
      });
      if (claim.count !== 1) throw new Error("Conflict: Another suggestion was already selected for this request.");

      const selected = await tx.guideSuggestion.updateMany({
        where: { id, requestId: suggestion.requestId, chosen: false },
        data: { chosen: true },
      });
      if (selected.count !== 1) throw new Error("Conflict: This suggestion was already selected.");

      const tour = tourId ? await tx.tour.findFirst({ where: { ...publicTourFilter(), currency: "USD", id: tourId } }) : null;
      if (tourId && (!tour || tour.agencyId !== suggestion.guide.agencyId || !tour.isActive)) throw new Error("The tour must belong to the selected guide's agency.");
      const failure = availabilityFailure(
        suggestion.guide.workingDays.map((day) => day.weekday),
        suggestion.guide.blockedDates.map((day) => day.date.toISOString().slice(0, 10)),
        suggestion.request.startDate,
        suggestion.request.endDate,
      );
      if (failure) throw new Error(failure);
      const conflict = await tx.booking.findFirst({
        where: { guideId: suggestion.guideId, status: { in: reservingBookingStatuses }, startDate: { lte: suggestion.request.endDate }, endDate: { gte: suggestion.request.startDate } },
        select: { id: true },
      });
      if (conflict) throw new Error("Conflict: The guide has a pending or confirmed booking during these dates.");

      const prices = calculatePrices(suggestion.guide.pricePerDay, tour?.price && tour.pricingModel ? priceForParty(tour.price, tour.pricingModel, suggestion.request.groupSize) : 0, dayCount(suggestion.request.startDate, suggestion.request.endDate));
      const created = await createBookingWithAudit(
        tx,
        {
          touristId: session.id,
          guideId: suggestion.guideId,
          agencyId: suggestion.guide.agencyId,
          tourId: tour?.id,
          guideSuggestionId: suggestion.id,
          tourLabel: tour?.name ?? `Private guide: ${suggestion.guide.name}`,
          startDate: suggestion.request.startDate,
          endDate: suggestion.request.endDate,
          groupSize: suggestion.request.groupSize,
          note: suggestion.request.interests,
          currency: "USD",
          ...prices,
        },
        {
          actorUserId: session.id,
          agencyId: suggestion.guide.agencyId,
          guideId: suggestion.guideId,
          tourId: tour?.id,
          startDate: suggestion.request.startDate.toISOString().slice(0, 10),
          endDate: suggestion.request.endDate.toISOString().slice(0, 10),
          currency: "USD",
          estimatedPrice: prices.estimatedPrice,
          source: "GUIDE_SUGGESTION",
        },
      );
      await tx.auditLog.create({ data: { actorUserId: session.id, action: "GUIDE_SUGGESTION_SELECTED", entityType: "GuideRequest", entityId: suggestion.requestId, agencyId: suggestion.guide.agencyId, metadata: { suggestionId: suggestion.id, bookingId: created.id } } });
      return created;
    }, { isolationLevel: "Serializable" });

    return NextResponse.json({ booking }, { status: 201 });
  } catch (error) {
    return errorResponse(error);
  }
}

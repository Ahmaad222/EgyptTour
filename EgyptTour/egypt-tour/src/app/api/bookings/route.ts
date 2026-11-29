import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getSession, ensureVerified } from "@/lib/auth";
import { errorResponse } from "@/lib/http";
import { assertGuideAvailableWith, dayCount, calculatePrices } from "@/lib/rules";
import { expirePendingBookings } from "@/lib/booking-sla";
import { vehicleAvailabilityFailure } from "@/lib/transport-availability";
import { dateFromIso, isBeforeCairoDate } from "@/lib/dates";
import { createBookingWithAudit } from "@/lib/booking-creation";
import { lockBookingResourcesWith } from "@/lib/booking-locks";

import { assertSameOrigin } from "@/lib/security";
export async function GET(request: Request) {
  try {
    const session = await getSession(); if (!session) throw new Error("Unauthorized"); ensureVerified(session);
    await expirePendingBookings();
    const url = new URL(request.url);
    const requestedAgencyId = url.searchParams.get("agencyId");
    const personalOnly = url.searchParams.get("scope") === "personal";
    if (requestedAgencyId && session.platformRole !== "SUPER_ADMIN" && !session.memberships.some((m) => m.agencyId === requestedAgencyId)) throw new Error("Forbidden");
    const membershipIds = requestedAgencyId ? [requestedAgencyId] : session.memberships.map((m) => m.agencyId);
    const where = session.platformRole === "SUPER_ADMIN" && !personalOnly ? {} : personalOnly || !membershipIds.length ? { touristId: session.id } : { OR: [{ touristId: session.id }, { agencyId: { in: membershipIds } }] };
    const bookings = await prisma.booking.findMany({ where, include: { guide: { select: { id: true, name: true } }, tour: { select: { id: true, name: true } }, agency: { select: { id: true, name: true } }, tourist: { select: { id: true, name: true, email: true } }, transportOffering: { select: { id: true, title: true, mode: true } }, vehicle: { select: { type: true, make: true, model: true } } }, orderBy: { createdAt: "desc" } });
    const transportWhere = session.platformRole === "SUPER_ADMIN" && !personalOnly
      ? {}
      : personalOnly || !membershipIds.length
        ? { touristId: session.id }
        : { OR: [{ touristId: session.id }, { agencyId: { in: membershipIds } }] };
    const transportBookings = await prisma.transportBooking.findMany({
      where: transportWhere,
      include: {
        agency: { select: { id: true, name: true } },
        tourist: { select: { id: true, name: true, email: true } },
        offering: { select: { id: true, title: true, mode: true, serviceType: true } },
        driver: { select: { id: true, name: true } },
        guide: { select: { id: true, name: true } },
        vehicle: { select: { id: true, type: true, make: true, model: true } },
      },
      orderBy: { createdAt: "desc" },
    });
    return NextResponse.json({ bookings, transportBookings });
  } catch (error) { return errorResponse(error); }
}

const createSchema = z.object({ guideId: z.string().min(1), tourId: z.string().optional().nullable(), transportOfferingId: z.string().optional().nullable(), startDate: z.iso.date(), endDate: z.iso.date(), groupSize: z.coerce.number().int().min(1).max(100), note: z.string().max(2000).optional(), currency: z.literal("USD").default("USD"), guideSuggestionId: z.string().optional() });
export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    const session = await getSession(); if (!session) throw new Error("Unauthorized"); ensureVerified(session);
    await expirePendingBookings();
    const input = createSchema.parse(await request.json());
    const start = dateFromIso(input.startDate); const end = dateFromIso(input.endDate);
    if (isBeforeCairoDate(input.startDate)) throw new Error("Past booking dates are not allowed.");
    if (end < start) throw new Error("End date must be the same as or after start date.");
    const guide = await prisma.guideProfile.findUnique({ where: { id: input.guideId }, include: { agency: { include: { members: { select: { userId: true } } } } } });
    if (!guide || guide.status !== "APPROVED" || guide.agency.status !== "APPROVED") throw new Error("This guide is not available for public booking.");
    const tour = input.tourId ? await prisma.tour.findUnique({ where: { id: input.tourId } }) : null;
    if (input.tourId && (!tour || !tour.isActive || tour.agencyId !== guide.agencyId)) throw new Error("The selected tour must be active and offered by the guide's agency.");
    if (tour && input.groupSize > tour.maxPartySize) throw new Error("The selected private experience cannot accommodate this group size.");
    const carOffering = input.transportOfferingId ? await prisma.transportOffering.findUnique({
      where: { id: input.transportOfferingId },
      include: { vehicle: { include: { blockedDates: true } }, guide: true, agency: true },
    }) : null;
    if (input.transportOfferingId && (!carOffering || carOffering.mode !== "GUIDE_AS_DRIVER" || carOffering.serviceType !== "GUIDED_DAY" || carOffering.guideId !== guide.id || carOffering.agencyId !== guide.agencyId || !carOffering.isActive || carOffering.status !== "APPROVED" || carOffering.agency.status !== "APPROVED" || carOffering.vehicle.status !== "APPROVED")) {
      throw new Error("The selected guide does not currently offer an approved private car for guided days.");
    }
    if (carOffering && (input.groupSize > carOffering.maxPassengers || input.groupSize > carOffering.vehicle.passengerCapacity)) throw new Error("The selected guide's vehicle does not have enough passenger seats.");
    if (carOffering) {
      const vehicleFailure = vehicleAvailabilityFailure(carOffering.vehicle.blockedDates.map((day) => day.date.toISOString().slice(0, 10)), start, end);
      if (vehicleFailure) throw new Error(vehicleFailure);
    }
    if (input.guideSuggestionId) {
      const suggestion = await prisma.guideSuggestion.findUnique({ where: { id: input.guideSuggestionId }, include: { request: true } });
      if (!suggestion || suggestion.guideId !== guide.id || suggestion.request.touristId !== session.id || suggestion.request.startDate.getTime() !== start.getTime() || suggestion.request.endDate.getTime() !== end.getTime() || suggestion.request.status !== "CHOSEN") throw new Error("Invalid guide suggestion selection.");
    }
    const booking = await prisma.$transaction(async (tx) => {
      const currentGuide = await tx.guideProfile.findUnique({ where: { id: guide.id }, include: { agency: true } });
      if (!currentGuide || currentGuide.status !== "APPROVED" || currentGuide.agency.status !== "APPROVED") throw new Error("The selected guide is no longer approved for booking.");
      await lockBookingResourcesWith(tx, [{ type: "guide", id: currentGuide.id }, { type: "vehicle", id: carOffering?.vehicleId }]);
      await assertGuideAvailableWith(tx, currentGuide.id, start, end);
      const currentTour = tour ? await tx.tour.findUnique({ where: { id: tour.id } }) : null;
      if (tour && (!currentTour || !currentTour.isActive || currentTour.agencyId !== currentGuide.agencyId)) throw new Error("The selected private experience is no longer available.");
      if (currentTour && input.groupSize > currentTour.maxPartySize) throw new Error("The selected private experience no longer has enough capacity.");
      const currentPrices = calculatePrices(currentGuide.pricePerDay, currentTour?.price ?? 0, dayCount(start, end));
      let transportPrice = new Prisma.Decimal(0);
      if (carOffering) {
        const currentCarOffering = await tx.transportOffering.findUnique({
          where: { id: carOffering.id },
          include: { vehicle: { include: { blockedDates: true } }, agency: true, guide: true },
        });
        if (!currentCarOffering || currentCarOffering.mode !== "GUIDE_AS_DRIVER" || currentCarOffering.serviceType !== "GUIDED_DAY" || currentCarOffering.guideId !== currentGuide.id || currentCarOffering.vehicle.guideId !== currentGuide.id || currentCarOffering.agencyId !== currentGuide.agencyId || !currentCarOffering.isActive || currentCarOffering.status !== "APPROVED" || currentCarOffering.agency.status !== "APPROVED" || currentCarOffering.vehicle.status !== "APPROVED") {
          throw new Error("The selected guide car is no longer available for booking.");
        }
        if (input.groupSize > currentCarOffering.maxPassengers || input.groupSize > currentCarOffering.vehicle.passengerCapacity) throw new Error("The selected guide vehicle no longer has enough passenger seats.");
        const vehicleFailure = vehicleAvailabilityFailure(currentCarOffering.vehicle.blockedDates.map((day) => day.date.toISOString().slice(0, 10)), start, end);
        if (vehicleFailure) throw new Error(vehicleFailure);
        transportPrice = new Prisma.Decimal(currentCarOffering.price).mul(dayCount(start, end)).toDecimalPlaces(2);
      }
      const estimatedPrice = currentPrices.estimatedPrice.plus(transportPrice);
      if (carOffering) {
        const carConflict = await tx.booking.findFirst({ where: { vehicleId: carOffering.vehicleId, status: { in: ["PENDING_AGENCY", "CONFIRMED"] }, startDate: { lte: end }, endDate: { gte: start } }, select: { id: true } });
        if (carConflict) throw new Error("The guide's vehicle already has a pending request or confirmed booking for these dates.");
        const transferConflict = await tx.transportBooking.findFirst({ where: { vehicleId: carOffering.vehicleId, status: { in: ["PENDING_AGENCY", "CONFIRMED"] }, startAt: { lt: new Date(end.getTime() + 86_400_000) }, endAt: { gte: start } }, select: { id: true } });
        if (transferConflict) throw new Error("The guide's vehicle already has an overlapping transport request or booking.");
      }
      return createBookingWithAudit(tx, {
      touristId: session.id,
      guideId: guide.id,
      agencyId: guide.agencyId,
      tourId: currentTour?.id,
      transportOfferingId: carOffering?.id,
      vehicleId: carOffering?.vehicleId,
      transportPrice,
      guideSuggestionId: input.guideSuggestionId,
      tourLabel: currentTour?.name ?? `Private guide: ${currentGuide.name}`,
      startDate: start,
      endDate: end,
      groupSize: input.groupSize,
      note: input.note,
      currency: "USD",
      guidePrice: currentPrices.guidePrice,
      tourPrice: currentPrices.tourPrice,
      estimatedPrice,
      status: "PENDING_AGENCY",
    }, {
      actorUserId: session.id,
      agencyId: guide.agencyId,
      guideId: guide.id,
      tourId: currentTour?.id,
      startDate: input.startDate,
      endDate: input.endDate,
      currency: "USD",
      estimatedPrice,
      source: input.guideSuggestionId ? "GUIDE_SUGGESTION" : "DIRECT",
      notifications: guide.agency.members.map((member) => ({ userId: member.userId, title: "New booking request", body: `${currentGuide.name}: ${input.startDate} to ${input.endDate}` })),
    });
    }, { isolationLevel: "Serializable" });
    return NextResponse.json({ booking }, { status: 201 });
  } catch (error) { return errorResponse(error); }
}

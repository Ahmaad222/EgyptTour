import { priceForParty } from "@/lib/catalog-price";
import { publicTourFilter } from "@/lib/public-catalog";
import { NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { Prisma } from "@prisma/client";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getSession, ensureVerified } from "@/lib/auth";
import { errorResponse } from "@/lib/http";
import { assertGuideAvailable, dayCount, calculatePrices, reservingBookingStatuses } from "@/lib/rules";
import { dateFromIso, isBeforeCairoDate, cairoDateTimeFromIso } from "@/lib/dates";
import { createBookingWithAudit } from "@/lib/booking-creation";
import { calculateTransportAddOnPrice, validateTransferLocation } from "@/lib/transport-addons";
import { lockBookingResourcesWith } from "@/lib/booking-locks";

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
    const bookings = await prisma.booking.findMany({ where, include: { guide: { select: { id: true, name: true } }, tour: { select: { id: true, name: true } }, agency: { select: { id: true, name: true } }, tourist: { select: { id: true, name: true, email: true } }, transportSegments: { include: { transportOffering: { include: { vehicle: true, driverProfile: true, guideProfile: true } } } }, review: true, payments: { select: { id: true, provider: true, status: true, amount: true, platformCommissionAmount: true, providerNetAmount: true, createdAt: true, paidAt: true }, orderBy: { createdAt: "desc" } } }, orderBy: { createdAt: "desc" } });
    return NextResponse.json({ bookings });
  } catch (error) { return errorResponse(error); }
}

const addOnSchema = z.object({
  serviceType: z.enum(["AIRPORT_TRANSFER", "HOTEL_TRANSFER", "CITY_TRANSFER", "INTERCITY_TRANSFER", "GUIDED_DAY"]),
  mode: z.enum(["DRIVER_ONLY", "DRIVER_AND_GUIDE", "GUIDE_AS_DRIVER"]),
  offeringId: z.string().optional().nullable(),
  pickupSelection: z.enum(["AIRPORT", "HOTEL", "CUSTOM", "EGYPTTOUR_SELECTS"]),
  pickupAddress: z.string().trim().max(300).optional(),
  dropoffSelection: z.enum(["AIRPORT", "HOTEL", "CUSTOM", "EGYPTTOUR_SELECTS"]),
  dropoffAddress: z.string().trim().max(300).optional(),
  serviceDate: z.iso.date(),
  serviceTime: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/).optional(),
  flightNumber: z.string().trim().max(30).optional(),
  flightArrivalAt: z.iso.datetime().optional(),
  passengerCount: z.coerce.number().int().min(1).max(100),
  luggageCount: z.coerce.number().int().min(0).max(100).default(0),
  durationHours: z.coerce.number().int().min(1).max(24).default(1),
});
const createSchema = z.object({
  guideId: z.string().min(1), tourId: z.string().optional().nullable(), startDate: z.iso.date(), endDate: z.iso.date(),
  groupSize: z.coerce.number().int().min(1).max(100), startTime: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/).optional(), note: z.string().max(2000).optional(),
  currency: z.literal("USD").default("USD"), guideSuggestionId: z.string().optional(),
  addOns: z.array(addOnSchema).max(5).default([]),
});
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
    const { guidePrice, tourPrice } = calculatePrices(guide.pricePerDay, tour?.price && tour.pricingModel ? priceForParty(tour.price, tour.pricingModel, input.groupSize) : 0, dayCount(start, end));
    const resolvedAddOns = await Promise.all(input.addOns.map(async (addOn) => {
      const serviceDate = dateFromIso(addOn.serviceDate);
      if (isBeforeCairoDate(addOn.serviceDate)) throw new Error("Past transfer dates are not allowed.");
      const transferDateMs = serviceDate.getTime();
      const earliestTransfer = start.getTime() - 7 * 24 * 60 * 60_000;
      const latestTransfer = end.getTime() + 7 * 24 * 60 * 60_000;
      if (transferDateMs < earliestTransfer || transferDateMs > latestTransfer) throw new Error("Transfer dates must be within seven days of the journey dates.");
      validateTransferLocation(addOn.pickupSelection, addOn.pickupAddress);
      validateTransferLocation(addOn.dropoffSelection, addOn.dropoffAddress);
      const locations = [...new Set([agency.city, ...guide.cities, ...(tour?.city ? [tour.city] : [])])];
      const eligibleWhere = {
        agencyId, serviceType: addOn.serviceType, mode: addOn.mode, isActive: true, status: "APPROVED" as const,
        currency: "USD", maxPassengers: { gte: addOn.passengerCount }, maxLuggage: { gte: addOn.luggageCount },
        agency: { status: "APPROVED" as const }, vehicle: { status: "APPROVED" as const },
        AND: [
          { OR: [{ driverId: null }, { driverProfile: { is: { status: "APPROVED" as const } } }] },
          { OR: [{ guideId: null }, { guideProfile: { is: { status: "APPROVED" as const } } }] },
        ],
        OR: [{ city: { in: locations } }, { destinations: { hasSome: locations } }],
      };
      const offering = addOn.offeringId
        ? await prisma.transportOffering.findFirst({ where: { ...eligibleWhere, id: addOn.offeringId }, include: { vehicle: true, driverProfile: true, guideProfile: true } })
        : await prisma.transportOffering.findFirst({ where: eligibleWhere, include: { vehicle: true, driverProfile: true, guideProfile: true }, orderBy: [{ price: "asc" }, { createdAt: "asc" }] });
      if (!offering) throw new Error("No approved transport offer matches this add-on, transport mode, passenger count and destination. Choose another option or remove the add-on.");
      const estimate = calculateTransportAddOnPrice({ unitPrice: offering.price, pricingModel: offering.pricingModel, durationHours: addOn.durationHours });
      const providerName = offering.driverProfile?.name ?? offering.guideProfile?.name ?? agency.name;
      const vehicleLabel = [offering.vehicle.make, offering.vehicle.model, offering.vehicle.type].filter(Boolean).join(" ");
      const startAt = cairoDateTimeFromIso(addOn.serviceDate, addOn.serviceTime || "00:00");
      const endAt = new Date(startAt.getTime() + (addOn.serviceTime ? 60 : 24 * 60) * 60_000);
      return {
        offering, serviceDate, serviceTime: addOn.serviceTime || null, startAt, endAt,
        pickupSelection: addOn.pickupSelection, pickupAddress: addOn.pickupSelection === "EGYPTTOUR_SELECTS" ? null : addOn.pickupAddress?.trim() || null,
        dropoffSelection: addOn.dropoffSelection, dropoffAddress: addOn.dropoffSelection === "EGYPTTOUR_SELECTS" ? null : addOn.dropoffAddress?.trim() || null,
        flightNumber: addOn.flightNumber || null, flightArrivalAt: addOn.flightArrivalAt ? new Date(addOn.flightArrivalAt) : null,
        passengerCount: addOn.passengerCount, luggageCount: addOn.luggageCount, durationHours: addOn.durationHours,
        estimatedPrice: estimate, providerNameSnapshot: providerName, vehicleLabelSnapshot: vehicleLabel,
        serviceType: addOn.serviceType, mode: addOn.mode, pricingModel: offering.pricingModel, unitPrice: offering.price,
      };
    }));
    const transportPrice = resolvedAddOns.reduce((sum, addOn) => sum.add(addOn.estimatedPrice), new Prisma.Decimal(0));
    const estimatedPrice = guidePrice.add(tourPrice).add(transportPrice);
    const booking = await prisma.$transaction(async (tx) => {
      const created = await createBookingWithAudit(tx, {
      touristId: session.id,
      guideId: guide.id,
      agencyId,
      tourId: tour?.id,
      guideSuggestionId: input.guideSuggestionId,
      tourLabel: tour?.name ?? `Private guide: ${guide.name}`,
      startDate: start,
      endDate: end,
      startTime: input.startTime || null,
      groupSize: input.groupSize,
      note: input.note,
      currency: "USD",
      guidePrice,
      tourPrice,
      transportPrice,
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
      notifications: agency.members.map((member) => ({ userId: member.userId, title: "New booking request", body: `${guide.name}: ${input.startDate} to ${input.endDate}${resolvedAddOns.length ? ` · ${resolvedAddOns.length} transport add-on(s)` : ""}` })),
    });
      if (resolvedAddOns.length) {
        await lockBookingResourcesWith(tx, resolvedAddOns.flatMap((item) => [
          { type: "driver" as const, id: item.offering.driverId },
          { type: "guide" as const, id: item.offering.guideId },
          { type: "vehicle" as const, id: item.offering.vehicleId },
        ]));
        // TransportBooking exclusions protect transport-to-transport conflicts.
        // Also check the legacy Booking table for guide-owned cars and guides
        // who are already reserved as the main tour guide.
        for (const item of resolvedAddOns) {
          const serviceDate = item.serviceDate;
          if (item.offering.guideId) {
            const guideConflict = await tx.booking.findFirst({
              where: { id: { not: created.id }, guideId: item.offering.guideId, status: { in: reservingBookingStatuses }, startDate: { lte: serviceDate }, endDate: { gte: serviceDate } },
              select: { id: true },
            });
            if (guideConflict) throw new Error("The selected guide/driver is already booked on this transfer date.");
          }
          const vehicleConflict = await tx.booking.findFirst({
            where: { id: { not: created.id }, vehicleId: item.offering.vehicleId, status: { in: reservingBookingStatuses }, startDate: { lte: serviceDate }, endDate: { gte: serviceDate } },
            select: { id: true },
          });
          if (vehicleConflict) throw new Error("The selected vehicle is already assigned to another journey on this transfer date.");
        }
        await tx.transportBooking.createMany({ data: resolvedAddOns.map((item) => ({
          id: randomUUID(), touristId: session.id, agencyId, offeringId: item.offering.id,
          parentBookingId: created.id, driverId: item.offering.driverId, guideId: item.offering.guideId,
          vehicleId: item.offering.vehicleId, mode: item.mode, serviceType: item.serviceType,
          startAt: item.startAt, endAt: item.endAt,
          pickupSelection: item.pickupSelection, pickupAddress: item.pickupAddress || "To be confirmed by EgyptTour",
          dropoffSelection: item.dropoffSelection, dropoffAddress: item.dropoffAddress || "To be confirmed by EgyptTour",
          flightNumber: item.flightNumber, flightArrivalAt: item.flightArrivalAt,
          passengerCount: item.passengerCount, luggageCount: item.luggageCount,
          currency: "USD", basePrice: item.unitPrice, guidePrice: new Prisma.Decimal(0),
          transportPrice: item.estimatedPrice, estimatedPrice: item.estimatedPrice,
          status: "PENDING_AGENCY", updatedAt: new Date(),
        })) });
        await tx.auditLog.create({ data: { actorUserId: session.id, action: "BOOKING_TRANSPORT_ADDONS_REQUESTED", entityType: "Booking", entityId: created.id, agencyId, metadata: { count: resolvedAddOns.length, total: transportPrice.toFixed(2), serviceTypes: resolvedAddOns.map((item) => item.serviceType) } } });
      }
      return tx.booking.findUniqueOrThrow({ where: { id: created.id }, include: { transportSegments: { include: { transportOffering: { include: { vehicle: true, driverProfile: true, guideProfile: true } } } } } });
    });
    return NextResponse.json({ booking }, { status: 201 });
  } catch (error) { return errorResponse(error); }
}

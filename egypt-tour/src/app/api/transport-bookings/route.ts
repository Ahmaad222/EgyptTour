import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getSession, ensureVerified } from "@/lib/auth";
import { errorResponse } from "@/lib/http";
import { assertSameOrigin, rateLimit } from "@/lib/security";
import { calculateTransportEstimate } from "@/lib/transport-rules";
import { expirePendingBookings } from "@/lib/booking-sla";
import { transportAvailabilityFailure, vehicleAvailabilityFailure } from "@/lib/transport-availability";
import { lockBookingResourcesWith } from "@/lib/booking-locks";

const activeStatuses = ["PENDING_AGENCY", "CONFIRMED"] as const;

export async function GET(request: Request) {
  try {
    const session = await getSession();
    if (!session) throw new Error("Unauthorized");
    ensureVerified(session);
    await expirePendingBookings();
    const params = new URL(request.url).searchParams;
    const agencyId = params.get("agencyId");
    const personal = params.get("scope") === "personal";
    const memberships = session.memberships.map((member) => member.agencyId);
    if (agencyId && session.platformRole !== "SUPER_ADMIN" && !memberships.includes(agencyId)) throw new Error("Forbidden");
    const where = session.platformRole === "SUPER_ADMIN" && !personal && !agencyId
      ? {}
      : personal || !memberships.length
        ? { touristId: session.id }
        : { OR: [{ touristId: session.id }, { agencyId: { in: agencyId ? [agencyId] : memberships } }] };
    const bookings = await prisma.transportBooking.findMany({
      where,
      include: {
        agency: { select: { id: true, name: true } },
        tourist: { select: { id: true, name: true, email: true } },
        offering: { select: { id: true, title: true, serviceType: true, mode: true } },
        driver: { select: { id: true, name: true } },
        guide: { select: { id: true, name: true } },
        vehicle: { select: { id: true, type: true, make: true, model: true } },
      },
      orderBy: { createdAt: "desc" },
      take: 200,
    });
    return NextResponse.json({ bookings });
  } catch (error) {
    return errorResponse(error);
  }
}

const createSchema = z.object({
  offeringId: z.string().min(1),
  startAt: z.iso.datetime({ offset: true }),
  endAt: z.iso.datetime({ offset: true }),
  pickupAddress: z.string().trim().min(3).max(500),
  dropoffAddress: z.string().trim().min(3).max(500),
  passengerCount: z.coerce.number().int().min(1).max(100),
  luggageCount: z.coerce.number().int().min(0).max(100).default(0),
  flightNumber: z.string().trim().max(40).optional(),
  flightArrivalAt: z.iso.datetime({ offset: true }).optional(),
  note: z.string().trim().max(2000).optional(),
});

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    const session = await getSession();
    if (!session) throw new Error("Unauthorized");
    ensureVerified(session);
    await expirePendingBookings();
    const limited = rateLimit(request, "transport-booking-request", 10, 60 * 60_000, session.id);
    if (limited) return limited;
    const input = createSchema.parse(await request.json());
    const startAt = new Date(input.startAt);
    const endAt = new Date(input.endAt);
    const now = new Date();
    if (startAt <= now) throw new Error("Transport booking time must be in the future.");
    if (endAt <= startAt) throw new Error("The end time must be after the pickup time.");
    if (input.flightArrivalAt && new Date(input.flightArrivalAt) > startAt) throw new Error("Flight arrival must be before the scheduled airport pickup time.");

    const offering = await prisma.transportOffering.findUnique({
      where: { id: input.offeringId },
      include: {
        agency: { include: { members: { select: { userId: true } } } },
        driver: { include: { workingDays: true, blockedDates: true } },
        guide: { include: { workingDays: true, blockedDates: true } },
        vehicle: { include: { blockedDates: true } },
      },
    });
    if (!offering || !offering.isActive || offering.status !== "APPROVED" || offering.agency.status !== "APPROVED" || offering.vehicle.status !== "APPROVED") {
      throw new Error("This transport service is not currently available for booking.");
    }
    if (input.passengerCount > offering.maxPassengers || input.passengerCount > offering.vehicle.passengerCapacity) throw new Error("The selected vehicle does not have enough passenger seats.");
    if (input.luggageCount > offering.maxLuggage || input.luggageCount > offering.vehicle.luggageCapacity) throw new Error("The selected vehicle does not have enough luggage capacity.");
    if (offering.driver && offering.driver.status !== "APPROVED") throw new Error("The selected driver is not currently bookable.");
    if (offering.guide && offering.guide.status !== "APPROVED") throw new Error("The selected guide is not currently bookable.");
    if (offering.driver) {
      const failure = transportAvailabilityFailure(offering.driver.workingDays.map((day) => day.weekday), offering.driver.blockedDates.map((day) => day.date.toISOString().slice(0, 10)), startAt, endAt, "driver");
      if (failure) throw new Error(failure);
    }
    if (offering.guide) {
      const failure = transportAvailabilityFailure(offering.guide.workingDays.map((day) => day.weekday), offering.guide.blockedDates.map((day) => day.date.toISOString().slice(0, 10)), startAt, endAt, "guide");
      if (failure) throw new Error(failure);
    }
    const vehicleFailure = vehicleAvailabilityFailure(offering.vehicle.blockedDates.map((day) => day.date.toISOString().slice(0, 10)), startAt, endAt);
    if (vehicleFailure) throw new Error(vehicleFailure);

    const overlap = await prisma.transportBooking.findFirst({
      where: {
        status: { in: [...activeStatuses] },
        startAt: { lt: endAt },
        endAt: { gt: startAt },
        OR: [
          { vehicleId: offering.vehicleId },
          ...(offering.driverId ? [{ driverId: offering.driverId }] : []),
          ...(offering.guideId ? [{ guideId: offering.guideId }] : []),
        ],
      },
      select: { id: true },
    });
    if (overlap) throw new Error("This driver, guide or vehicle already has a booking during the selected time.");
    const tourOverlap = await prisma.booking.findFirst({
      where: {
        status: { in: ["PENDING_AGENCY", "CONFIRMED"] },
        startDate: { lte: endAt },
        endDate: { gte: startAt },
        OR: [
          { vehicleId: offering.vehicleId },
          ...(offering.guideId ? [{ guideId: offering.guideId }] : []),
        ],
      },
      select: { id: true },
    });
    if (tourOverlap) throw new Error("The selected vehicle or guide already has a tour booking during this time.");

    const booking = await prisma.$transaction(async (tx) => {
      const currentOffering = await tx.transportOffering.findUnique({
        where: { id: input.offeringId },
        include: {
          agency: { include: { members: { select: { userId: true } } } },
          driver: { include: { workingDays: true, blockedDates: true } },
          guide: { include: { workingDays: true, blockedDates: true } },
          vehicle: { include: { blockedDates: true } },
        },
      });
      if (!currentOffering || !currentOffering.isActive || currentOffering.status !== "APPROVED" || currentOffering.agency.status !== "APPROVED" || currentOffering.vehicle.status !== "APPROVED") {
        throw new Error("This transport service is no longer available for booking.");
      }
      await lockBookingResourcesWith(tx, [
        { type: "driver", id: currentOffering.driverId },
        { type: "guide", id: currentOffering.guideId },
        { type: "vehicle", id: currentOffering.vehicleId },
      ]);
      if (currentOffering.driver && currentOffering.driver.status !== "APPROVED") throw new Error("The selected driver is no longer approved.");
      if (currentOffering.guide && currentOffering.guide.status !== "APPROVED") throw new Error("The selected guide is no longer approved.");
      if (input.passengerCount > currentOffering.maxPassengers || input.passengerCount > currentOffering.vehicle.passengerCapacity) throw new Error("The selected vehicle no longer has enough passenger seats.");
      if (input.luggageCount > currentOffering.maxLuggage || input.luggageCount > currentOffering.vehicle.luggageCapacity) throw new Error("The selected vehicle no longer has enough luggage capacity.");
      if (currentOffering.driver) {
        const failure = transportAvailabilityFailure(currentOffering.driver.workingDays.map((day) => day.weekday), currentOffering.driver.blockedDates.map((day) => day.date.toISOString().slice(0, 10)), startAt, endAt, "driver");
        if (failure) throw new Error(failure);
      }
      if (currentOffering.guide) {
        const failure = transportAvailabilityFailure(currentOffering.guide.workingDays.map((day) => day.weekday), currentOffering.guide.blockedDates.map((day) => day.date.toISOString().slice(0, 10)), startAt, endAt, "guide");
        if (failure) throw new Error(failure);
      }
      const vehicleFailure = vehicleAvailabilityFailure(currentOffering.vehicle.blockedDates.map((day) => day.date.toISOString().slice(0, 10)), startAt, endAt);
      if (vehicleFailure) throw new Error(vehicleFailure);

      const conflictInsideTransaction = await tx.transportBooking.findFirst({
        where: {
          status: { in: [...activeStatuses] },
          startAt: { lt: endAt },
          endAt: { gt: startAt },
          OR: [
            { vehicleId: currentOffering.vehicleId },
            ...(currentOffering.driverId ? [{ driverId: currentOffering.driverId }] : []),
            ...(currentOffering.guideId ? [{ guideId: currentOffering.guideId }] : []),
          ],
        },
        select: { id: true },
      });
      if (conflictInsideTransaction) throw new Error("This driver, guide or vehicle already has a booking during the selected time.");
      const tourOverlapInsideTransaction = await tx.booking.findFirst({
        where: {
          status: { in: ["PENDING_AGENCY", "CONFIRMED"] },
          startDate: { lte: endAt },
          endDate: { gte: startAt },
          OR: [
            { vehicleId: currentOffering.vehicleId },
            ...(currentOffering.guideId ? [{ guideId: currentOffering.guideId }] : []),
          ],
        },
        select: { id: true },
      });
      if (tourOverlapInsideTransaction) throw new Error("The selected vehicle or guide already has a pending or confirmed tour booking during this time.");

      const currentEstimate = calculateTransportEstimate({
        mode: currentOffering.mode,
        pricingModel: currentOffering.pricingModel,
        baseRate: Number(currentOffering.price),
        guideDailyRate: currentOffering.guide ? Number(currentOffering.guide.pricePerDay) : 0,
        startAt,
        endAt,
      });
      const created = await tx.transportBooking.create({
        data: {
          touristId: session.id,
          agencyId: currentOffering.agencyId,
          offeringId: currentOffering.id,
          driverId: currentOffering.driverId,
          guideId: currentOffering.guideId,
          vehicleId: currentOffering.vehicleId,
          mode: currentOffering.mode,
          serviceType: currentOffering.serviceType,
          startAt,
          endAt,
          pickupAddress: input.pickupAddress,
          dropoffAddress: input.dropoffAddress,
          flightNumber: input.flightNumber,
          flightArrivalAt: input.flightArrivalAt ? new Date(input.flightArrivalAt) : null,
          passengerCount: input.passengerCount,
          luggageCount: input.luggageCount,
          note: input.note,
          currency: currentOffering.currency,
          basePrice: currentOffering.price,
          guidePrice: currentEstimate.guidePrice,
          transportPrice: currentEstimate.transportPrice,
          estimatedPrice: currentEstimate.estimatedPrice,
          status: "PENDING_AGENCY",
        },
        include: {
          agency: { select: { id: true, name: true } },
          offering: { select: { id: true, title: true, mode: true, serviceType: true } },
          vehicle: { select: { type: true, make: true, model: true } },
          driver: { select: { name: true } },
          guide: { select: { name: true } },
        },
      });
      await tx.auditLog.create({
        data: {
          actorUserId: session.id,
          action: "TRANSPORT_BOOKING_REQUESTED",
          entityType: "TransportBooking",
          entityId: created.id,
          agencyId: currentOffering.agencyId,
          metadata: {
            offeringId: currentOffering.id,
            mode: currentOffering.mode,
            startAt: startAt.toISOString(),
            endAt: endAt.toISOString(),
            estimatedPrice: currentEstimate.estimatedPrice,
          },
        },
      });
      for (const member of currentOffering.agency.members) {
        await tx.notification.create({
          data: {
            userId: member.userId,
            title: "New private transport request",
            body: `${currentOffering.title}: ${startAt.toISOString()}`,
          },
        });
      }
      return created;
    }, { isolationLevel: "Serializable" });
    return NextResponse.json({ booking }, { status: 201 });
  } catch (error) {
    return errorResponse(error);
  }
}

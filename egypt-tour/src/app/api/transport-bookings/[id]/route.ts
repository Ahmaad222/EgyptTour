import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { z } from "zod";
import { getSession, ensureVerified } from "@/lib/auth";
import { errorResponse } from "@/lib/http";
import { prisma } from "@/lib/prisma";
import { assertSameOrigin } from "@/lib/security";
import { expirePendingBookings } from "@/lib/booking-sla";
import { transportAvailabilityFailure, vehicleAvailabilityFailure } from "@/lib/transport-availability";
import { lockBookingResourcesWith } from "@/lib/booking-locks";
import { createCommissionEntry, earnCommissionForCompletion, markCommissionForCancellation } from "@/lib/commission";

const bodySchema = z.object({
  action: z.enum(["confirm", "reject", "cancel", "complete"]),
  finalPrice: z.coerce.number().finite().nonnegative().optional(),
  reason: z.string().trim().max(1000).optional(),
});

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    assertSameOrigin(request);
    const session = await getSession();
    if (!session) throw new Error("Unauthorized");
    ensureVerified(session);
    await expirePendingBookings();
    const { id } = await context.params;
    const input = bodySchema.parse(await request.json());
    const admin = session.platformRole === "SUPER_ADMIN";
    const now = new Date();

    const booking = await prisma.$transaction(async (tx) => {
      const current = await tx.transportBooking.findUnique({
        where: { id },
        include: { agency: true, driver: { include: { workingDays: true, blockedDates: true } }, guide: { include: { workingDays: true, blockedDates: true } }, vehicle: { include: { blockedDates: true } }, tourist: true, offering: true },
      });
      if (!current) throw new Error("Not found");
      const membership = session.memberships.find((item) => item.agencyId === current.agencyId);
      const tourist = current.touristId === session.id;

      if (input.action === "cancel") {
        if (!admin && !tourist) throw new Error("Forbidden");
        if (!["PENDING_AGENCY", "CONFIRMED"].includes(current.status)) throw new Error("Conflict: This transport booking can no longer be cancelled.");
        if (!admin && current.startAt <= now) throw new Error("Only future transport bookings can be cancelled by the traveller.");
        const changed = await tx.transportBooking.updateMany({
          where: { id, status: current.status },
          data: { status: "CANCELLED", cancelledAt: now, cancelledByUserId: session.id, cancellationReason: input.reason },
        });
        if (changed.count !== 1) throw new Error("Conflict: The transport booking changed while cancelling. Refresh and try again.");
        await markCommissionForCancellation(tx, { transportBookingId: id, now });
        await tx.auditLog.create({ data: { actorUserId: session.id, action: admin ? "ADMIN_TRANSPORT_BOOKING_CANCELLED" : "TRANSPORT_BOOKING_CANCELLED", entityType: "TransportBooking", entityId: id, agencyId: current.agencyId, reason: input.reason } });
        await tx.notification.create({ data: { userId: current.touristId, title: "Transport request cancelled", body: current.offering.title } });
        return tx.transportBooking.findUniqueOrThrow({ where: { id } });
      }

      if (!admin && (!membership || !["OWNER", "STAFF"].includes(membership.role))) throw new Error("Forbidden");
      if (input.action === "confirm") {
        if (current.status !== "PENDING_AGENCY") throw new Error("Conflict: Only pending transport requests can be confirmed.");
        await lockBookingResourcesWith(tx, [
          { type: "driver", id: current.driverId },
          { type: "guide", id: current.guideId },
          { type: "vehicle", id: current.vehicleId },
        ]);
        if (current.responseDeadlineAt <= now) throw new Error("Conflict: The 24-hour provider response window has expired.");
        if (input.finalPrice === undefined) throw new Error("Set a final price before confirming.");
        if (current.agency.status !== "APPROVED" || current.vehicle.status !== "APPROVED" || current.offering.status !== "APPROVED") throw new Error("The provider, service and vehicle must remain approved to confirm this request.");
        if (current.driver && current.driver.status !== "APPROVED") throw new Error("The assigned driver is not approved.");
        if (current.guide && current.guide.status !== "APPROVED") throw new Error("The assigned guide is not approved.");
        if (current.driver) {
          const failure = transportAvailabilityFailure(current.driver.workingDays.map((day) => day.weekday), current.driver.blockedDates.map((day) => day.date.toISOString().slice(0, 10)), current.startAt, current.endAt, "driver");
          if (failure) throw new Error(failure);
        }
        if (current.guide) {
          const failure = transportAvailabilityFailure(current.guide.workingDays.map((day) => day.weekday), current.guide.blockedDates.map((day) => day.date.toISOString().slice(0, 10)), current.startAt, current.endAt, "guide");
          if (failure) throw new Error(failure);
        }
        const vehicleFailure = vehicleAvailabilityFailure(current.vehicle.blockedDates.map((day) => day.date.toISOString().slice(0, 10)), current.startAt, current.endAt);
        if (vehicleFailure) throw new Error(vehicleFailure);
        const conflict = await tx.transportBooking.findFirst({
          where: {
            id: { not: id },
            status: { in: ["PENDING_AGENCY", "CONFIRMED"] },
            startAt: { lt: current.endAt },
            endAt: { gt: current.startAt },
            OR: [
              { vehicleId: current.vehicleId },
              ...(current.driverId ? [{ driverId: current.driverId }] : []),
              ...(current.guideId ? [{ guideId: current.guideId }] : []),
            ],
          },
          select: { id: true },
        });
        if (conflict) throw new Error("Conflict: The driver, guide or vehicle has another overlapping request or booking.");
        const tourVehicleConflict = await tx.booking.findFirst({
          where: {
            status: { in: ["PENDING_AGENCY", "CONFIRMED"] },
            vehicleId: current.vehicleId,
            startDate: { lte: current.endAt },
            endDate: { gte: current.startAt },
          },
          select: { id: true },
        });
        if (tourVehicleConflict) throw new Error("Conflict: The selected vehicle has an overlapping guide-tour booking.");
        if (current.guideId) {
          const guideConflict = await tx.booking.findFirst({
            where: { guideId: current.guideId, status: { in: ["PENDING_AGENCY", "CONFIRMED"] }, startDate: { lte: current.endAt }, endDate: { gte: current.startAt } },
            select: { id: true },
          });
          if (guideConflict) throw new Error("Conflict: The selected guide already has a tour booking during this period.");
        }
        const finalPrice = new Prisma.Decimal(input.finalPrice.toFixed(2));
        const changed = await tx.transportBooking.updateMany({
          where: { id, status: "PENDING_AGENCY" },
          data: { status: "CONFIRMED", finalPrice, respondedAt: now, respondedByUserId: session.id },
        });
        if (changed.count !== 1) throw new Error("Conflict: The transport request changed while it was being confirmed.");
        await createCommissionEntry(tx, {
          transportBookingId: id,
          agencyId: current.agencyId,
          providerType: current.agency.providerType,
          serviceType: "TRANSPORT",
          currency: current.currency,
          finalPrice,
          now,
        });
        await tx.auditLog.create({ data: { actorUserId: session.id, action: admin ? "ADMIN_TRANSPORT_BOOKING_CONFIRMED" : "TRANSPORT_BOOKING_CONFIRMED", entityType: "TransportBooking", entityId: id, agencyId: current.agencyId, metadata: { finalPrice: finalPrice.toFixed(2), currency: current.currency } } });
        await tx.notification.create({ data: { userId: current.touristId, title: "Your transport request was confirmed", body: `${current.offering.title} · ${finalPrice.toFixed(2)} ${current.currency}` } });
        return tx.transportBooking.findUniqueOrThrow({ where: { id } });
      }

      if (input.action === "reject") {
        if (current.status !== "PENDING_AGENCY") throw new Error("Conflict: Only pending transport requests can be rejected.");
        if (!input.reason) throw new Error("A rejection reason is required.");
        const changed = await tx.transportBooking.updateMany({
          where: { id, status: "PENDING_AGENCY" },
          data: { status: "REJECTED", rejectionReason: input.reason, respondedAt: now, respondedByUserId: session.id },
        });
        if (changed.count !== 1) throw new Error("Conflict: The transport request changed while rejecting it.");
        await tx.auditLog.create({ data: { actorUserId: session.id, action: admin ? "ADMIN_TRANSPORT_BOOKING_REJECTED" : "TRANSPORT_BOOKING_REJECTED", entityType: "TransportBooking", entityId: id, agencyId: current.agencyId, reason: input.reason } });
        await tx.notification.create({ data: { userId: current.touristId, title: "Your transport request was declined", body: input.reason } });
        return tx.transportBooking.findUniqueOrThrow({ where: { id } });
      }

      if (current.status !== "CONFIRMED" || current.endAt >= now) throw new Error("Conflict: Only transport bookings that have already ended can be completed.");
      const changed = await tx.transportBooking.updateMany({ where: { id, status: "CONFIRMED" }, data: { status: "COMPLETED", completedAt: now, respondedAt: now, respondedByUserId: session.id } });
      if (changed.count !== 1) throw new Error("Conflict: The transport booking changed while completing it.");
      await earnCommissionForCompletion(tx, { transportBookingId: id, now });
      await tx.auditLog.create({ data: { actorUserId: session.id, action: admin ? "ADMIN_TRANSPORT_BOOKING_COMPLETED" : "TRANSPORT_BOOKING_COMPLETED", entityType: "TransportBooking", entityId: id, agencyId: current.agencyId } });
      return tx.transportBooking.findUniqueOrThrow({ where: { id } });
    }, { isolationLevel: "Serializable" });

    return NextResponse.json({ booking });
  } catch (error) {
    return errorResponse(error);
  }
}

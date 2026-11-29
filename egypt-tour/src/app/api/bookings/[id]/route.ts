import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { z } from "zod";
import { getSession, ensureVerified } from "@/lib/auth";
import { errorResponse } from "@/lib/http";
import { prisma } from "@/lib/prisma";
import { availabilityFailure } from "@/lib/rules";
import { isAfterCairoDate, isBeforeCairoDate } from "@/lib/dates";
import { assertSameOrigin } from "@/lib/security";
import { expirePendingBookings } from "@/lib/booking-sla";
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
    const result = await prisma.$transaction(async (tx) => {
      const current = await tx.booking.findUnique({
        where: { id },
        include: { guide: { include: { workingDays: true, blockedDates: true, agency: true } }, transportOffering: { include: { vehicle: true, agency: true } }, vehicle: true },
      });
      if (!current) throw new Error("Not found");
      const membership = session.memberships.find((m) => m.agencyId === current.agencyId);
      const tourist = current.touristId === session.id;
      if (input.action === "cancel") {
        if (!admin && !tourist) throw new Error("Forbidden");
        if (!["PENDING_AGENCY", "CONFIRMED"].includes(current.status)) throw new Error("Conflict: This booking can no longer be cancelled.");
        if (!admin && !isAfterCairoDate(current.startDate, now)) throw new Error("Only the tourist may cancel before the Cairo start date.");
        const changed = await tx.booking.updateMany({
          where: { id, status: current.status },
          data: { status: "CANCELLED", cancelledAt: now, cancelledByUserId: session.id, cancellationReason: input.reason },
        });
        if (changed.count !== 1) throw new Error("Conflict: The booking changed while you were cancelling it. Refresh and try again.");
        await markCommissionForCancellation(tx, { bookingId: id, now });
        await tx.auditLog.create({ data: { actorUserId: session.id, action: admin ? "ADMIN_BOOKING_CANCELLED" : "BOOKING_CANCELLED", entityType: "Booking", entityId: id, agencyId: current.agencyId, reason: input.reason } });
        return tx.booking.findUniqueOrThrow({ where: { id } });
      }

      if (!admin && !membership) throw new Error("Forbidden");
      if (input.action === "confirm") {
        if (membership?.role !== "OWNER" && membership?.role !== "STAFF" && !admin) throw new Error("Forbidden");
        if (current.status !== "PENDING_AGENCY") throw new Error("Conflict: Only pending agency requests can be confirmed.");
        await lockBookingResourcesWith(tx, [{ type: "guide", id: current.guideId }, { type: "vehicle", id: current.vehicleId }]);
        if (current.responseDeadlineAt <= now) throw new Error("Conflict: The 24-hour provider response window has expired.");
        if (input.finalPrice === undefined) throw new Error("Set a final price before confirming.");
        const guide = current.guide;
        if (guide.status !== "APPROVED" || guide.agency.status !== "APPROVED") throw new Error("The guide and agency must be approved to confirm a booking.");
        if (current.transportOfferingId) {
          if (!current.transportOffering || !current.vehicle || current.transportOffering.mode !== "GUIDE_AS_DRIVER" || current.transportOffering.guideId !== current.guideId || !current.transportOffering.isActive || current.transportOffering.status !== "APPROVED" || current.vehicle.status !== "APPROVED" || current.transportOffering.agency.status !== "APPROVED") {
            throw new Error("The selected guide car and transport service must remain approved before confirmation.");
          }
          if (current.groupSize > current.vehicle.passengerCapacity) throw new Error("The selected guide car no longer has enough passenger seats.");
          const vehicleBookingConflict = await tx.booking.findFirst({
            where: { id: { not: id }, vehicleId: current.vehicleId, status: "CONFIRMED", startDate: { lte: current.endDate }, endDate: { gte: current.startDate } },
            select: { id: true },
          });
          if (vehicleBookingConflict) throw new Error("Conflict: The selected guide vehicle has another confirmed booking during these dates.");
          const transportConflict = await tx.transportBooking.findFirst({
            where: { vehicleId: current.vehicleId!, status: { in: ["PENDING_AGENCY", "CONFIRMED"] }, startAt: { lt: new Date(current.endDate.getTime() + 86_400_000) }, endAt: { gte: current.startDate } },
            select: { id: true },
          });
          if (transportConflict) throw new Error("Conflict: The selected guide vehicle has an overlapping transport request or booking.");
        }
        const failure = availabilityFailure(
          guide.workingDays.map((day) => day.weekday),
          guide.blockedDates.map((day) => day.date.toISOString().slice(0, 10)),
          current.startDate,
          current.endDate,
        );
        if (failure) throw new Error(failure);
        const conflict = await tx.booking.findFirst({
          where: { id: { not: id }, guideId: current.guideId, status: "CONFIRMED", startDate: { lte: current.endDate }, endDate: { gte: current.startDate } },
          select: { id: true },
        });
        if (conflict) throw new Error("Conflict: The guide has a confirmed booking during these dates.");
        const finalPrice = new Prisma.Decimal(input.finalPrice.toFixed(2));
        const changed = await tx.booking.updateMany({
          where: { id, status: "PENDING_AGENCY" },
          data: { status: "CONFIRMED", finalPrice, respondedAt: now, respondedByUserId: session.id },
        });
        if (changed.count !== 1) throw new Error("Conflict: The booking changed while it was being confirmed. Refresh and try again.");
        await createCommissionEntry(tx, {
          bookingId: id,
          agencyId: current.agencyId,
          providerType: guide.agency.providerType,
          serviceType: "TOUR",
          currency: current.currency,
          finalPrice,
          now,
        });
        await tx.auditLog.create({ data: { actorUserId: session.id, action: admin ? "ADMIN_BOOKING_CONFIRMED" : "BOOKING_CONFIRMED", entityType: "Booking", entityId: id, agencyId: current.agencyId, metadata: { finalPrice: finalPrice.toFixed(2), currency: current.currency } } });
        await tx.notification.create({ data: { userId: current.touristId, title: "Your booking request was confirmed", body: `${guide.name} · ${finalPrice.toFixed(2)} ${current.currency}` } });
        return tx.booking.findUniqueOrThrow({ where: { id } });
      }

      if (membership?.role !== "OWNER" && membership?.role !== "STAFF" && !admin) throw new Error("Forbidden");
      if (input.action === "reject") {
        if (current.status !== "PENDING_AGENCY") throw new Error("Conflict: Only pending requests can be rejected.");
        if (!input.reason) throw new Error("A rejection reason is required.");
        const changed = await tx.booking.updateMany({ where: { id, status: "PENDING_AGENCY" }, data: { status: "REJECTED", rejectionReason: input.reason, respondedAt: now, respondedByUserId: session.id } });
        if (changed.count !== 1) throw new Error("Conflict: The booking changed while it was being rejected. Refresh and try again.");
        await tx.auditLog.create({ data: { actorUserId: session.id, action: admin ? "ADMIN_BOOKING_REJECTED" : "BOOKING_REJECTED", entityType: "Booking", entityId: id, agencyId: current.agencyId, reason: input.reason } });
        await tx.notification.create({ data: { userId: current.touristId, title: "Your booking request was declined", body: input.reason } });
        return tx.booking.findUniqueOrThrow({ where: { id } });
      }

      if (current.status !== "CONFIRMED" || !isBeforeCairoDate(current.endDate, now)) throw new Error("Conflict: Only bookings ending before the current Cairo date may be completed.");
      const changed = await tx.booking.updateMany({ where: { id, status: "CONFIRMED" }, data: { status: "COMPLETED", completedAt: now, respondedAt: now, respondedByUserId: session.id } });
      if (changed.count !== 1) throw new Error("Conflict: The booking changed while it was being completed. Refresh and try again.");
      await earnCommissionForCompletion(tx, { bookingId: id, now });
      await tx.auditLog.create({ data: { actorUserId: session.id, action: admin ? "ADMIN_BOOKING_COMPLETED" : "BOOKING_COMPLETED", entityType: "Booking", entityId: id, agencyId: current.agencyId } });
      return tx.booking.findUniqueOrThrow({ where: { id } });
    }, { isolationLevel: "Serializable" });
    return NextResponse.json({ booking: result });
  } catch (error) {
    return errorResponse(error);
  }
}

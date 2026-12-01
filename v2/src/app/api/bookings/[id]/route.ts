import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { z } from "zod";
import { getSession, ensureVerified } from "@/lib/auth";
import { errorResponse } from "@/lib/http";
import { prisma } from "@/lib/prisma";
import { reservingBookingStatuses, availabilityFailure } from "@/lib/rules";
import { isAfterCairoDate, isBeforeCairoDate } from "@/lib/dates";
import { assertSameOrigin } from "@/lib/security";
import { createBookingCommissionEntries, earnCompletionCommissions, reverseBookingCommissions } from "@/lib/commission";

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

    const { id } = await context.params;
    const input = bodySchema.parse(await request.json());
    const admin = session.platformRole === "SUPER_ADMIN";
    const now = new Date();
    const result = await prisma.$transaction(async (tx) => {
      const current = await tx.booking.findUnique({
        where: { id },
        include: { guide: { include: { workingDays: true, blockedDates: true, agency: true } }, transportSegments: { include: { transportOffering: true, vehicle: true, driverProfile: true, guideProfile: true } }, payments: { where: { status: { in: ["SUCCEEDED", "PARTIALLY_REFUNDED"] } }, select: { id: true, status: true } } },
      });
      if (!current) throw new Error("Not found");
      const membership = session.memberships.find((m) => m.agencyId === current.agencyId);
      const tourist = current.touristId === session.id;
      if (input.action === "cancel") {
        if (!admin && !tourist) throw new Error("Forbidden");
        if (!["PENDING_AGENCY", "CONFIRMED"].includes(current.status)) throw new Error("Conflict: This booking can no longer be cancelled.");
        if (current.payments.length) throw new Error("This booking has a successful or partial payment. Complete the refund through the payment provider first; cancellation will be available after the refund is confirmed.");
        if (!admin && !isAfterCairoDate(current.startDate, now)) throw new Error("Only the tourist may cancel before the Cairo start date.");
        const changed = await tx.booking.updateMany({
          where: { id, status: current.status },
          data: { status: "CANCELLED", cancelledAt: now, cancelledByUserId: session.id, cancellationReason: input.reason },
        });
        if (changed.count !== 1) throw new Error("Conflict: The booking changed while you were cancelling it. Refresh and try again.");
        await tx.transportBooking.updateMany({ where: { parentBookingId: id, status: { in: ["PENDING_AGENCY", "CONFIRMED"] } }, data: { status: "CANCELLED", cancelledAt: now, cancelledByUserId: session.id, cancellationReason: input.reason, updatedAt: now } });
        await reverseBookingCommissions(tx, id, now);
        await tx.auditLog.create({ data: { actorUserId: session.id, action: admin ? "ADMIN_BOOKING_CANCELLED" : "BOOKING_CANCELLED", entityType: "Booking", entityId: id, agencyId: current.agencyId, reason: input.reason } });
        return tx.booking.findUniqueOrThrow({ where: { id }, include: { transportSegments: true } });
      }

      if (!admin && !membership) throw new Error("Forbidden");
      if (input.action === "confirm") {
        if (membership?.role !== "OWNER" && membership?.role !== "STAFF" && !admin) throw new Error("Forbidden");
        if (current.status !== "PENDING_AGENCY") throw new Error("Conflict: Only pending agency requests can be confirmed.");
        if (input.finalPrice === undefined) throw new Error("Set a final price before confirming.");
        const guide = current.guide;
        if (guide.status !== "APPROVED" || !guide.agency || guide.agency.status !== "APPROVED") {
          throw new Error("The guide and agency must be approved to confirm a booking.");
        }
        const unavailableTransfer = current.transportSegments.some((segment) =>
          !segment.transportOffering.isActive || segment.transportOffering.status !== "APPROVED" ||
          segment.vehicle.status !== "APPROVED" ||
          (segment.driverId && segment.driverProfile?.status !== "APPROVED") ||
          (segment.guideId && segment.guideProfile?.status !== "APPROVED")
        );
        if (unavailableTransfer) throw new Error("One of the selected transfer providers, vehicles or offers is no longer approved. Ask the traveller to review the transfer options.");
        const failure = availabilityFailure(
          guide.workingDays.map((day) => day.weekday),
          guide.blockedDates.map((day) => day.date.toISOString().slice(0, 10)),
          current.startDate,
          current.endDate,
        );
        if (failure) throw new Error(failure);
        const conflict = await tx.booking.findFirst({
          where: { id: { not: id }, guideId: current.guideId, status: { in: reservingBookingStatuses }, startDate: { lte: current.endDate }, endDate: { gte: current.startDate } },
          select: { id: true },
        });
        if (conflict) throw new Error("Conflict: The guide has a pending or confirmed booking during these dates.");
        const transferConflict = await tx.transportBooking.findFirst({
          where: { guideId: current.guideId, status: { in: reservingBookingStatuses }, startAt: { lt: new Date(current.endDate.getTime() + 24 * 60 * 60_000) }, endAt: { gt: current.startDate }, OR: [{ parentBookingId: null }, { parentBookingId: { not: id } }] },
          select: { id: true },
        });
        if (transferConflict) throw new Error("Conflict: The guide is already committed to another transport service during these dates.");
        const finalPrice = new Prisma.Decimal(input.finalPrice.toFixed(2));
        const changed = await tx.booking.updateMany({
          where: { id, status: "PENDING_AGENCY" },
          data: { status: "CONFIRMED", finalPrice, respondedAt: now, respondedByUserId: session.id },
        });
        if (changed.count !== 1) throw new Error("Conflict: The booking changed while it was being confirmed. Refresh and try again.");
        await tx.transportBooking.updateMany({ where: { parentBookingId: id, status: "PENDING_AGENCY" }, data: { status: "CONFIRMED", respondedAt: now, respondedByUserId: session.id, updatedAt: now } });
        const commission = await createBookingCommissionEntries(tx, id);
        if (commission.missingRules.length) await tx.auditLog.create({ data: { actorUserId: session.id, action: "COMMISSION_RULE_MISSING", entityType: "Booking", entityId: id, agencyId: current.agencyId, metadata: { missingServiceTypes: commission.missingRules } } });
        await tx.auditLog.create({ data: { actorUserId: session.id, action: admin ? "ADMIN_BOOKING_CONFIRMED" : "BOOKING_CONFIRMED", entityType: "Booking", entityId: id, agencyId: current.agencyId, metadata: { finalPrice: finalPrice.toFixed(2), currency: current.currency, commissionEntriesCreated: commission.created } } });
        return tx.booking.findUniqueOrThrow({ where: { id }, include: { transportSegments: true, commissionEntry: true } });
      }

      if (membership?.role !== "OWNER" && membership?.role !== "STAFF" && !admin) throw new Error("Forbidden");
      if (input.action === "reject") {
        if (current.status !== "PENDING_AGENCY") throw new Error("Conflict: Only pending requests can be rejected.");
        if (!input.reason) throw new Error("A rejection reason is required.");
        const changed = await tx.booking.updateMany({ where: { id, status: "PENDING_AGENCY" }, data: { status: "REJECTED", rejectionReason: input.reason, respondedAt: now, respondedByUserId: session.id } });
        if (changed.count !== 1) throw new Error("Conflict: The booking changed while it was being rejected. Refresh and try again.");
        await tx.transportBooking.updateMany({ where: { parentBookingId: id, status: "PENDING_AGENCY" }, data: { status: "REJECTED", rejectionReason: input.reason, respondedAt: now, respondedByUserId: session.id, updatedAt: now } });
        await tx.auditLog.create({ data: { actorUserId: session.id, action: admin ? "ADMIN_BOOKING_REJECTED" : "BOOKING_REJECTED", entityType: "Booking", entityId: id, agencyId: current.agencyId, reason: input.reason } });
        return tx.booking.findUniqueOrThrow({ where: { id } });
      }

      if (current.status !== "CONFIRMED" || !isBeforeCairoDate(current.endDate, now)) throw new Error("Conflict: Only bookings ending before the current Cairo date may be completed.");
      if (current.transportSegments.some((segment) => segment.status === "CONFIRMED" && segment.endAt > now)) throw new Error("Complete all linked airport and hotel transfers before completing this journey.");
      const changed = await tx.booking.updateMany({ where: { id, status: "CONFIRMED" }, data: { status: "COMPLETED", completedAt: now, respondedAt: now, respondedByUserId: session.id } });
      if (changed.count !== 1) throw new Error("Conflict: The booking changed while it was being completed. Refresh and try again.");
      await tx.transportBooking.updateMany({ where: { parentBookingId: id, status: "CONFIRMED" }, data: { status: "COMPLETED", completedAt: now, respondedAt: now, respondedByUserId: session.id, updatedAt: now } });
      await earnCompletionCommissions(tx, id, now);
      await tx.auditLog.create({ data: { actorUserId: session.id, action: admin ? "ADMIN_BOOKING_COMPLETED" : "BOOKING_COMPLETED", entityType: "Booking", entityId: id, agencyId: current.agencyId } });
      return tx.booking.findUniqueOrThrow({ where: { id }, include: { transportSegments: true, commissionEntry: true } });
    }, { isolationLevel: "Serializable" });
    return NextResponse.json({ booking: result });
  } catch (error) {
    return errorResponse(error);
  }
}

import { prisma } from "@/lib/prisma";
import { earnPaymentCommissions, reverseBookingCommissions } from "@/lib/commission";

export async function settlePayment(paymentId: string, providerTransactionId?: string | null) {
  return prisma.$transaction(async (tx) => {
    const payment = await tx.payment.findUnique({ where: { id: paymentId } });
    if (!payment) throw new Error("Payment record not found.");
    if (payment.status === "SUCCEEDED") return payment;
    const updated = await tx.payment.update({
      where: { id: payment.id },
      data: { status: "SUCCEEDED", providerTransactionId: providerTransactionId || undefined, paidAt: new Date(), failureReason: null },
    });
    const booking = await tx.booking.findUnique({ where: { id: payment.bookingId }, select: { agencyId: true } });
    await earnPaymentCommissions(tx, payment.bookingId, new Date());
    await tx.auditLog.create({
      data: { actorUserId: payment.touristId, action: "BOOKING_PAYMENT_SUCCEEDED", entityType: "Payment", entityId: payment.id, agencyId: booking?.agencyId, metadata: { provider: payment.provider, amount: payment.amount.toFixed(2), currency: payment.currency } },
    });
    return updated;
  });
}

export async function failPayment(paymentId: string, reason: string) {
  return prisma.payment.updateMany({
    where: { id: paymentId, status: "PENDING" },
    data: { status: "FAILED", failureReason: reason.slice(0, 500), updatedAt: new Date() },
  });
}

export async function cancelPayment(paymentId: string) {
  return prisma.payment.updateMany({
    where: { id: paymentId, status: "PENDING" },
    data: { status: "CANCELLED", updatedAt: new Date() },
  });
}

export async function refundPayment(paymentId: string) {
  return prisma.$transaction(async (tx) => {
    const payment = await tx.payment.findUnique({ where: { id: paymentId } });
    if (!payment || payment.status === "REFUNDED") return payment;
    const updated = await tx.payment.update({ where: { id: paymentId }, data: { status: "REFUNDED", updatedAt: new Date() } });
    const now = new Date();
    const booking = await tx.booking.findUnique({ where: { id: payment.bookingId }, select: { id: true, agencyId: true, status: true } });
    if (booking?.status === "CONFIRMED") {
      await tx.booking.update({ where: { id: booking.id }, data: { status: "CANCELLED", cancelledAt: now, cancelledByUserId: payment.touristId, cancellationReason: "Full payment refund confirmed by the payment provider." } });
      await tx.transportBooking.updateMany({ where: { parentBookingId: booking.id, status: { in: ["PENDING_AGENCY", "CONFIRMED"] } }, data: { status: "CANCELLED", cancelledAt: now, cancelledByUserId: payment.touristId, cancellationReason: "Parent booking payment refunded.", updatedAt: now } });
    }
    await reverseBookingCommissions(tx, payment.bookingId, now);
    await tx.auditLog.create({
      data: { actorUserId: payment.touristId, action: "BOOKING_PAYMENT_REFUNDED", entityType: "Payment", entityId: payment.id, agencyId: booking?.agencyId, metadata: { provider: payment.provider, amount: payment.amount.toFixed(2), currency: payment.currency } },
    });
    return updated;
  });
}

import { NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getSession, ensureVerified } from "@/lib/auth";
import { assertSameOrigin } from "@/lib/security";
import { errorResponse } from "@/lib/http";
import { createPaypalOrder, createKashierCheckout, retrieveKashierPayment } from "@/lib/payment-gateways";
import { cancelPayment } from "@/lib/payment-settlement";
import { createBookingCommissionEntries } from "@/lib/commission";

const inputSchema = z.object({ provider: z.enum(["KASHIER", "PAYPAL"]) });

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    assertSameOrigin(request);
    const session = await getSession();
    if (!session) throw new Error("Unauthorized");
    ensureVerified(session);
    const { id } = await context.params;
    const input = inputSchema.parse(await request.json());
    const booking = await prisma.booking.findFirst({
      where: { id, touristId: session.id },
      include: {
        tourist: { select: { email: true } },
        payments: { orderBy: { createdAt: "desc" }, take: 1 },
        commissionEntry: true,
        transportSegments: { include: { commissionEntry: true } },
      },
    });
    if (!booking) throw new Error("Booking not found.");
    if (booking.status !== "CONFIRMED" || !booking.finalPrice || booking.finalPrice.lte(0)) {
      throw new Error("Payment is available after the agency confirms your booking and final price.");
    }
    const latestPayment = booking.payments[0];
    if (latestPayment?.status === "SUCCEEDED") throw new Error("This booking has already been paid.");
    if (latestPayment?.status === "PARTIALLY_REFUNDED") throw new Error("A partial refund is under review. Contact EgyptTour support before attempting another payment.");
    if (latestPayment?.status === "PENDING" && latestPayment.checkoutUrl) {
      let providerSessionExpired = false;
      if (latestPayment.provider === "KASHIER" && latestPayment.providerCheckoutId) {
        const providerSession = await retrieveKashierPayment(latestPayment.providerCheckoutId);
        providerSessionExpired = ["EXPIRED", "ABANDONED", "FAILED", "REJECTED", "VOIDED"].includes(providerSession.status);
      }
      if (!providerSessionExpired) {
        if (latestPayment.provider !== input.provider) throw new Error(`A ${latestPayment.provider} checkout is already in progress. Resume it before switching methods.`);
        return NextResponse.json({ paymentId: latestPayment.id, checkoutUrl: latestPayment.checkoutUrl });
      }
      await cancelPayment(latestPayment.id);
    }
    if (booking.currency !== "USD") throw new Error("Only USD checkout is currently enabled.");
    const hasAnyCommission = Boolean(booking.commissionEntry) || booking.transportSegments.some((segment) => Boolean(segment.commissionEntry));
    if (!hasAnyCommission) {
      const commission = await prisma.$transaction((tx) => createBookingCommissionEntries(tx, booking.id));
      if (commission.missingRules.length) throw new Error("The platform commission rules are not configured for this booking. Contact EgyptTour support.");
    }
    const refreshed = await prisma.booking.findUniqueOrThrow({
      where: { id: booking.id },
      include: { commissionEntry: true, transportSegments: { include: { commissionEntry: true } } },
    });
    const commissionAmount = [
      refreshed.commissionEntry?.commissionAmount,
      ...refreshed.transportSegments.map((segment) => segment.commissionEntry?.commissionAmount),
    ].reduce<number>((sum, value) => sum + (value == null ? 0 : Number(value)), 0);
    const amount = Number(booking.finalPrice);
    const created = await prisma.payment.create({
      data: {
        id: randomUUID(), bookingId: booking.id, touristId: session.id, provider: input.provider,
        amount: booking.finalPrice, currency: booking.currency,
        platformCommissionAmount: commissionAmount.toFixed(2),
        providerNetAmount: (amount - commissionAmount).toFixed(2),
        status: "PENDING", updatedAt: new Date(),
      },
    });
    try {
      const checkout = input.provider === "KASHIER"
        ? await createKashierCheckout({ paymentId: created.id, bookingId: booking.id, amount: created.amount.toFixed(2), currency: created.currency, email: booking.tourist.email, touristId: session.id, requestUrl: request.url })
        : await createPaypalOrder({ paymentId: created.id, bookingId: booking.id, amount: created.amount.toFixed(2), currency: created.currency, requestUrl: request.url });
      const payment = await prisma.payment.update({
        where: { id: created.id },
        data: { ...(input.provider === "KASHIER" ? { providerCheckoutId: checkout.id } : { providerOrderId: checkout.id }), checkoutUrl: checkout.url, updatedAt: new Date() },
      });
      return NextResponse.json({ paymentId: payment.id, checkoutUrl: checkout.url });
    } catch (error) {
      await prisma.payment.update({ where: { id: created.id }, data: { status: "FAILED", failureReason: error instanceof Error ? error.message.slice(0, 500) : "Checkout setup failed.", updatedAt: new Date() } });
      throw error;
    }
  } catch (error) {
    return errorResponse(error);
  }
}

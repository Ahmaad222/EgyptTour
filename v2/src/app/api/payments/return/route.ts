import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getSession, ensureVerified } from "@/lib/auth";
import { assertSameOrigin } from "@/lib/security";
import { errorResponse } from "@/lib/http";
import { capturePaypalOrder, retrievePaypalOrder, retrieveKashierPayment } from "@/lib/payment-gateways";
import { settlePayment } from "@/lib/payment-settlement";

const returnSchema = z.object({
  provider: z.enum(["kashier", "paypal"]),
  sessionId: z.string().optional(),
  token: z.string().optional(),
  paymentId: z.string().optional(),
});

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    const session = await getSession();
    if (!session) throw new Error("Unauthorized");
    ensureVerified(session);
    const input = returnSchema.parse(await request.json());
    if (input.provider === "kashier") {
      if (!input.paymentId) throw new Error("The card payment reference is missing.");
      const payment = await prisma.payment.findFirst({ where: { id: input.paymentId, touristId: session.id, provider: "KASHIER", providerCheckoutId: { not: null } } });
      if (!payment?.providerCheckoutId) throw new Error("The card payment does not belong to this account.");
      if (payment.status === "SUCCEEDED") return NextResponse.json({ ok: true, message: "Your card payment was already confirmed." });
      const result = await retrieveKashierPayment(payment.providerCheckoutId);
      if (!["PAID", "CAPTURED"].includes(result.status) || result.merchantOrderId !== payment.id ||
        result.currency !== payment.currency || Number(result.amount).toFixed(2) !== Number(payment.amount).toFixed(2)) {
        throw new Error("Kashier has not confirmed the full booking payment.");
      }
      await settlePayment(payment.id, result.transactionId || result.orderId);
      return NextResponse.json({ ok: true, message: "Your card payment was confirmed by Kashier." });
    }
    if (!input.token || !input.paymentId) throw new Error("The PayPal order details are missing.");
    const payment = await prisma.payment.findFirst({ where: { id: input.paymentId, touristId: session.id, provider: "PAYPAL", providerOrderId: input.token } });
    if (!payment) throw new Error("The PayPal order does not belong to this account.");
    if (payment.status === "SUCCEEDED") return NextResponse.json({ ok: true, message: "Your PayPal payment was already confirmed." });
    // The verified PayPal webhook may have captured the order just before
    // the browser returned. Re-read the order if a repeated capture is rejected.
    const order = await capturePaypalOrder(input.token).catch(() => retrievePaypalOrder(input.token!));
    const capture = order.purchase_units?.flatMap((unit) => unit.payments?.captures ?? []).find((item) => item.status === "COMPLETED");
    const customId = order.purchase_units?.[0]?.custom_id;
    if (order.status !== "COMPLETED" || customId !== payment.id || !capture || capture.amount.currency_code !== payment.currency || Number(capture.amount.value) !== Number(payment.amount)) {
      throw new Error("PayPal has not confirmed the full booking amount.");
    }
    await settlePayment(payment.id, capture.id);
    return NextResponse.json({ ok: true, message: "Your PayPal payment was confirmed." });
  } catch (error) {
    return errorResponse(error);
  }
}

import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getSession, ensureVerified } from "@/lib/auth";
import { assertSameOrigin } from "@/lib/security";
import { errorResponse } from "@/lib/http";
import { cancelPayment, settlePayment } from "@/lib/payment-settlement";
import { retrieveKashierPayment } from "@/lib/payment-gateways";

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    const session = await getSession();
    if (!session) throw new Error("Unauthorized");
    ensureVerified(session);
    const { paymentId } = z.object({ paymentId: z.string().min(1) }).parse(await request.json());
    const payment = await prisma.payment.findFirst({ where: { id: paymentId, touristId: session.id, status: "PENDING" } });
    if (!payment) return NextResponse.json({ ok: true });
    // Do not create a second live checkout while a provider session/order may
    // still be payable. Kashier sessions expire automatically; a retry reuses
    // the same URL until the provider reports a final expired state.
    if (payment.provider === "KASHIER" && payment.providerCheckoutId) {
      const result = await retrieveKashierPayment(payment.providerCheckoutId);
      if (["PAID", "CAPTURED"].includes(result.status) && result.merchantOrderId === payment.id &&
        result.currency === payment.currency && Number(result.amount).toFixed(2) === Number(payment.amount).toFixed(2)) {
        await settlePayment(payment.id, result.transactionId || result.orderId);
      } else if (["EXPIRED", "ABANDONED", "FAILED", "REJECTED", "VOIDED"].includes(result.status)) {
        await cancelPayment(payment.id);
      }
    }
    return NextResponse.json({ ok: true });
  } catch (error) {
    return errorResponse(error);
  }
}

import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { retrieveKashierPayment, verifyKashierWebhook } from "@/lib/payment-gateways";
import { settlePayment, failPayment, refundPayment, cancelPayment } from "@/lib/payment-settlement";

export async function POST(request: Request) {
  try {
    const event = await request.json() as {
      event?: string;
      data?: Record<string, unknown> & { signatureKeys?: string[] };
    };
    if (!(await verifyKashierWebhook({ headers: request.headers, event }))) {
      return new NextResponse(null, { status: 401 });
    }
    const data = event.data ?? {};
    const requiredSignedFields = ["merchantOrderId", "status", "amount", "currency"];
    if (event.event === "pay" || event.event === "capture") requiredSignedFields.push("transactionId");
    if (!data.signatureKeys || requiredSignedFields.some((field) => !data.signatureKeys?.includes(field))) {
      return new NextResponse(null, { status: 400 });
    }
    const paymentId = String(data.merchantOrderId || "");
    const payment = await prisma.payment.findFirst({ where: { id: paymentId, provider: "KASHIER" } });
    if (!payment) return new NextResponse(null, { status: 200 });
    if (data.status === "SUCCESS" && (event.event === "pay" || event.event === "capture")) {
      if (!payment.providerCheckoutId || data.currency !== payment.currency) return new NextResponse(null, { status: 400 });
      const verified = await retrieveKashierPayment(payment.providerCheckoutId);
      if (!["PAID", "CAPTURED"].includes(verified.status) || verified.merchantOrderId !== payment.id ||
        verified.currency !== payment.currency || Number(verified.amount).toFixed(2) !== Number(payment.amount).toFixed(2)) {
        return new NextResponse(null, { status: 409 });
      }
      await settlePayment(payment.id, String(data.transactionId));
    } else if (data.status === "FAILURE" && event.event === "pay") {
      await failPayment(payment.id, "Kashier reported that the card payment failed.");
    } else if (data.status === "SUCCESS" && event.event === "refund") {
      const refunded = Number(data.amount);
      const original = Number(payment.amount);
      const fullRefund = refunded === original || refunded === Math.round(original * 100);
      if (fullRefund) await refundPayment(payment.id);
      else await prisma.payment.updateMany({ where: { id: payment.id, status: "SUCCEEDED" }, data: { status: "PARTIALLY_REFUNDED", updatedAt: new Date() } });
    } else if (data.status === "SUCCESS" && event.event === "partial_refund") {
      await prisma.payment.updateMany({ where: { id: payment.id, status: "SUCCEEDED" }, data: { status: "PARTIALLY_REFUNDED", updatedAt: new Date() } });
    } else if (data.status === "SUCCESS" && event.event === "void") {
      await cancelPayment(payment.id);
    }
    return new NextResponse(null, { status: 200 });
  } catch {
    return new NextResponse(null, { status: 500 });
  }
}

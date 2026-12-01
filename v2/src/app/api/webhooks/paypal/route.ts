import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { verifyPaypalWebhook } from "@/lib/payment-gateways";
import { settlePayment, refundPayment } from "@/lib/payment-settlement";

export async function POST(request: Request) {
  try {
    const event = await request.json() as {
      id?: string; event_type?: string; resource?: {
        id?: string; custom_id?: string; amount?: { value?: string; currency_code?: string };
        supplementary_data?: { related_ids?: { order_id?: string } };
      };
    };
    if (!(await verifyPaypalWebhook({ headers: request.headers, event }))) {
      return NextResponse.json({ error: "Invalid PayPal webhook signature." }, { status: 400 });
    }
    const resource = event.resource ?? {};
    if (event.event_type === "PAYMENT.CAPTURE.COMPLETED" && resource.custom_id && resource.amount) {
      const payment = await prisma.payment.findFirst({ where: { id: resource.custom_id, provider: "PAYPAL" } });
      if (payment && resource.amount.currency_code === payment.currency && Number(resource.amount.value) === Number(payment.amount)) {
        await settlePayment(payment.id, resource.id);
      }
    } else if (event.event_type === "PAYMENT.CAPTURE.REFUNDED") {
      const orderId = resource.supplementary_data?.related_ids?.order_id;
      const payment = await prisma.payment.findFirst({ where: { provider: "PAYPAL", OR: [
        ...(orderId ? [{ providerOrderId: orderId }] : []),
        ...(resource.id ? [{ providerTransactionId: resource.id }] : []),
      ] } });
      if (payment) await refundPayment(payment.id);
    }
    return NextResponse.json({ received: true, eventId: event.id });
  } catch {
    return NextResponse.json({ error: "PayPal webhook event could not be processed." }, { status: 500 });
  }
}

import { NextResponse } from "next/server";
import { paymentAvailability } from "@/lib/payment-gateways";

export async function GET() {
  return NextResponse.json({ providers: paymentAvailability() }, { headers: { "Cache-Control": "no-store" } });
}

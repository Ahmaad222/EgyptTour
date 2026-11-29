import { NextResponse } from "next/server";
import { expirePendingBookings } from "@/lib/booking-sla";
import { isCronAuthorized } from "@/lib/cron-auth";

export async function GET(request: Request) {
  if (!process.env.CRON_SECRET) return NextResponse.json({ error: "CRON_SECRET is not configured." }, { status: 503 });
  if (!isCronAuthorized(request, process.env.CRON_SECRET)) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  try { return NextResponse.json({ ok: true, ...(await expirePendingBookings()) }); }
  catch { return NextResponse.json({ error: "Could not expire overdue booking requests." }, { status: 500 }); }
}

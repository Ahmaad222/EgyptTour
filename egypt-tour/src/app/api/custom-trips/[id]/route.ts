import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getSession, ensureVerified } from "@/lib/auth";
import { errorResponse } from "@/lib/http";
import { assertSameOrigin } from "@/lib/security";
import { calculateCommissionAmounts, findActiveCommissionRule } from "@/lib/commission";
export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    assertSameOrigin(request);
    const session = await getSession();
    if (!session) throw new Error("Unauthorized");
    ensureVerified(session);
    const { id } = await context.params;
    const body = z.discriminatedUnion("action", [
      z.object({ action: z.literal("offer"), agencyId: z.string().min(1), price: z.coerce.number().positive().max(1000000), message: z.string().trim().min(10).max(3000) }),
      z.object({ action: z.literal("accept") }),
      z.object({ action: z.literal("reject") }),
    ]).parse(await request.json());
    const trip = await prisma.customTripRequest.findUnique({ where: { id } });
    if (!trip) throw new Error("Not found");
    if (body.action === "offer") {
      const membership = session.memberships.find((m) => m.agencyId === body.agencyId);
      if ((!membership || membership.agency.status !== "APPROVED") && session.platformRole !== "SUPER_ADMIN") throw new Error("Only approved agency partners can submit quotes.");
      if (trip.status === "ACCEPTED" || trip.status === "CANCELLED" || trip.status === "REJECTED") throw new Error("This request is already closed.");
      if (trip.agencyId && trip.agencyId !== body.agencyId) throw new Error("Another agency has already submitted the current offer.");
      const agency = await prisma.agency.findUnique({
        where: { id: body.agencyId },
        select: { id: true, status: true, providerType: true },
      });
      if (!agency) throw new Error("Not found");
      if (agency.status !== "APPROVED" && session.platformRole !== "SUPER_ADMIN") {
        throw new Error("Only approved agency partners can submit quotes.");
      }
      const quotedPrice = new Prisma.Decimal(body.price.toFixed(2));
      const now = new Date();
      const updated = await prisma.$transaction(async (tx) => {
        const rule = await findActiveCommissionRule(tx, "TOUR", agency.providerType);
        const commission = rule ? calculateCommissionAmounts(quotedPrice, rule.rateBps) : null;
        return tx.customTripRequest.update({
          where: { id },
          data: {
            agencyId: body.agencyId,
            quotedPrice,
            quoteMessage: body.message,
            commissionRate: rule ? new Prisma.Decimal(rule.rateBps).div(100).toDecimalPlaces(2) : null,
            platformCommission: commission?.commissionAmount ?? null,
            quotedAt: now,
            status: "QUOTED",
          },
        });
      });
      return NextResponse.json({ trip: updated });
    }
    if (trip.touristId !== session.id) throw new Error("Forbidden");
    if (body.action === "accept") {
      if (trip.status !== "QUOTED" && trip.status !== "NEGOTIATION") throw new Error("There is no active offer to accept.");
      const updated = await prisma.customTripRequest.update({
        where: { id },
        data: { status: "ACCEPTED", acceptedAt: new Date() },
        select: { id: true, status: true, acceptedAt: true },
      });
      return NextResponse.json({ trip: updated, paymentRequired: true, message: "Offer accepted. Payment integration is required before confirming a paid booking." });
    }
    const updated = await prisma.customTripRequest.update({
      where: { id },
      data: { status: "REJECTED" },
      select: { id: true, status: true },
    });
    return NextResponse.json({ trip: updated });
  } catch (error) { return errorResponse(error); }
}

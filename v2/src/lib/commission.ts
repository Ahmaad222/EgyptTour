import { randomUUID } from "node:crypto";
import { Prisma } from "@prisma/client";
import type { Prisma as PrismaTypes } from "@prisma/client";

type Tx = PrismaTypes.TransactionClient;

async function activeRule(tx: Tx, serviceType: "TOUR" | "TRANSPORT", providerType: "AGENCY" | "INDEPENDENT_GUIDE" | "TRANSPORT_PROVIDER") {
  const exact = await tx.commissionRule.findFirst({
    where: { serviceType, providerType, isActive: true },
    orderBy: { updatedAt: "desc" },
  });
  if (exact) return exact;
  return tx.commissionRule.findFirst({
    where: { serviceType, providerType: null, isActive: true },
    orderBy: { updatedAt: "desc" },
  });
}

export function calculateCommissionAmount(amount: Prisma.Decimal, rateBps: number) {
  if (!Number.isSafeInteger(rateBps) || rateBps < 1 || rateBps > 10000) throw new Error("Commission rate must be between 1 and 10000 basis points.");
  if (!amount.isFinite() || amount.lt(0)) throw new Error("Commission base amount is invalid.");
  return amount.mul(rateBps).div(10000).toDecimalPlaces(2);
}

async function createEntry(tx: Tx, input: {
  bookingId?: string; transportBookingId?: string; agencyId: string;
  serviceType: "TOUR" | "TRANSPORT"; providerType: "AGENCY" | "INDEPENDENT_GUIDE" | "TRANSPORT_PROVIDER";
  amount: Prisma.Decimal; currency: string;
}) {
  if (input.amount.lte(0)) return false;
  const rule = await activeRule(tx, input.serviceType, input.providerType);
  if (!rule) return false;
  const commissionAmount = calculateCommissionAmount(input.amount, rule.rateBps);
  const now = new Date();
  await tx.commissionEntry.create({
    data: {
      id: randomUUID(), bookingId: input.bookingId, transportBookingId: input.transportBookingId,
      agencyId: input.agencyId, ruleId: rule.id, providerType: input.providerType,
      serviceType: input.serviceType, ruleNameSnapshot: rule.name,
      calculationBase: rule.calculationBase, earningTrigger: rule.earningTrigger,
      currency: input.currency, grossAmount: input.amount, commissionRateBps: rule.rateBps,
      commissionAmount, providerNetAmount: input.amount.sub(commissionAmount),
      status: rule.earningTrigger === "ON_CONFIRMATION" ? "EARNED" : "PENDING",
      earnedAt: rule.earningTrigger === "ON_CONFIRMATION" ? now : null, updatedAt: now,
    },
  });
  return true;
}

/**
 * Create immutable commission snapshots from the confirmed booking total.
 * When the agency changes the total, the amount is allocated proportionally
 * across the original tour/guide and each selected transfer add-on.
 */
export async function createBookingCommissionEntries(tx: Tx, bookingId: string) {
  const booking = await tx.booking.findUnique({
    where: { id: bookingId },
    include: { guide: true, transportSegments: { orderBy: { createdAt: "asc" } } },
  });
  if (!booking || !booking.finalPrice) return { created: 0, missingRules: [] as string[] };
  const finalTotal = new Prisma.Decimal(booking.finalPrice);
  const estimateTotal = new Prisma.Decimal(booking.estimatedPrice);
  const addOnEstimate = booking.transportSegments.reduce((sum, item) => sum.add(item.estimatedPrice), new Prisma.Decimal(0));
  const missingRules: string[] = [];
  let allocated = new Prisma.Decimal(0);
  let created = 0;
  for (let index = 0; index < booking.transportSegments.length; index += 1) {
    const segment = booking.transportSegments[index];
    const amount = index === booking.transportSegments.length - 1
      ? (estimateTotal.gt(0) ? finalTotal.mul(addOnEstimate).div(estimateTotal).sub(allocated).toDecimalPlaces(2) : new Prisma.Decimal(0))
      : (estimateTotal.gt(0) ? finalTotal.mul(segment.estimatedPrice).div(estimateTotal).toDecimalPlaces(2) : new Prisma.Decimal(0));
    allocated = allocated.add(amount);
    await tx.transportBooking.update({ where: { id: segment.id }, data: { finalPrice: amount } });
    const made = await createEntry(tx, {
      transportBookingId: segment.id, agencyId: booking.agencyId,
      serviceType: "TRANSPORT", providerType: "TRANSPORT_PROVIDER", amount, currency: booking.currency,
    });
    if (made) created += 1; else missingRules.push("TRANSPORT");
  }
  const tourAndGuideAmount = finalTotal.sub(allocated);
  const providerType = booking.guide.agencyId ? "AGENCY" : "INDEPENDENT_GUIDE";
  const madeTour = await createEntry(tx, {
    bookingId: booking.id, agencyId: booking.agencyId, serviceType: "TOUR",
    providerType, amount: tourAndGuideAmount, currency: booking.currency,
  });
  if (madeTour) created += 1; else if (tourAndGuideAmount.gt(0)) missingRules.push("TOUR");
  return { created, missingRules: [...new Set(missingRules)] };
}

export async function earnPaymentCommissions(tx: Tx, bookingId: string, now = new Date()) {
  const segments = await tx.transportBooking.findMany({ where: { parentBookingId: bookingId }, select: { id: true } });
  const ids = segments.map((item) => item.id);
  await tx.commissionEntry.updateMany({
    where: { status: "PENDING", earningTrigger: "ON_PAYMENT", OR: [
      { bookingId }, ...(ids.length ? [{ transportBookingId: { in: ids } }] : []),
    ] },
    data: { status: "EARNED", earnedAt: now, updatedAt: now },
  });
}

export async function earnCompletionCommissions(tx: Tx, bookingId: string, now = new Date()) {
  const segments = await tx.transportBooking.findMany({ where: { parentBookingId: bookingId }, select: { id: true } });
  const ids = segments.map((item) => item.id);
  await tx.commissionEntry.updateMany({
    where: { status: "PENDING", earningTrigger: "ON_COMPLETION", OR: [
      { bookingId }, ...(ids.length ? [{ transportBookingId: { in: ids } }] : []),
    ] },
    data: { status: "EARNED", earnedAt: now, updatedAt: now },
  });
}

export async function reverseBookingCommissions(tx: Tx, bookingId: string, now = new Date()) {
  const segments = await tx.transportBooking.findMany({ where: { parentBookingId: bookingId }, select: { id: true } });
  const ids = segments.map((item) => item.id);
  const where = { OR: [{ bookingId }, ...(ids.length ? [{ transportBookingId: { in: ids } }] : [])] };
  await tx.commissionEntry.updateMany({ where: { ...where, status: "PENDING" }, data: { status: "VOID", updatedAt: now } });
  await tx.commissionEntry.updateMany({ where: { ...where, status: "EARNED" }, data: { status: "REVERSAL_REQUIRED", reversalRequiredAt: now, updatedAt: now } });
}

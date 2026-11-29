import { Prisma, type ProviderType } from "@prisma/client";

type CommissionService = "TOUR" | "TRANSPORT";
type CommissionTarget = { bookingId?: string; transportBookingId?: string };

export function calculateCommissionAmounts(grossAmount: string | number | Prisma.Decimal, rateBps: number) {
  if (!Number.isInteger(rateBps) || rateBps < 1 || rateBps > 10_000) {
    throw new Error("Commission rate must be between 1 and 10,000 basis points.");
  }
  const gross = new Prisma.Decimal(grossAmount).toDecimalPlaces(2, Prisma.Decimal.ROUND_HALF_UP);
  if (!gross.isFinite() || gross.isNegative()) throw new Error("Commission base must be a valid non-negative amount.");
  const commission = gross.mul(rateBps).div(10_000).toDecimalPlaces(2, Prisma.Decimal.ROUND_HALF_UP);
  const providerNet = gross.minus(commission).toDecimalPlaces(2, Prisma.Decimal.ROUND_HALF_UP);
  return { grossAmount: gross, commissionAmount: commission, providerNetAmount: providerNet };
}

function assertSingleTarget(target: CommissionTarget) {
  if (Boolean(target.bookingId) === Boolean(target.transportBookingId)) {
    throw new Error("A commission entry must reference exactly one booking.");
  }
}

async function findEntry(tx: Prisma.TransactionClient, target: CommissionTarget) {
  assertSingleTarget(target);
  if (target.bookingId) return tx.commissionEntry.findUnique({ where: { bookingId: target.bookingId } });
  return tx.commissionEntry.findUnique({ where: { transportBookingId: target.transportBookingId! } });
}

export async function findActiveCommissionRule(
  tx: Prisma.TransactionClient,
  serviceType: CommissionService,
  providerType: ProviderType,
) {
  return await tx.commissionRule.findFirst({
    where: { serviceType, providerType, isActive: true },
  }) ?? await tx.commissionRule.findFirst({
    where: { serviceType, providerType: null, isActive: true },
  });
}

export async function createCommissionEntry(
  tx: Prisma.TransactionClient,
  input: CommissionTarget & {
    agencyId: string;
    providerType: ProviderType;
    serviceType: CommissionService;
    currency: string;
    finalPrice: Prisma.Decimal;
    now: Date;
  },
) {
  assertSingleTarget(input);
  const existing = await findEntry(tx, input);
  if (existing) return existing;

  const rule = await findActiveCommissionRule(tx, input.serviceType, input.providerType);
  if (!rule) return null;

  const amounts = calculateCommissionAmounts(input.finalPrice, rule.rateBps);
  const earnedImmediately = rule.earningTrigger === "ON_CONFIRMATION";
  return tx.commissionEntry.create({
    data: {
      bookingId: input.bookingId,
      transportBookingId: input.transportBookingId,
      agencyId: input.agencyId,
      ruleId: rule.id,
      providerType: input.providerType,
      serviceType: input.serviceType,
      ruleNameSnapshot: rule.name,
      calculationBase: rule.calculationBase,
      earningTrigger: rule.earningTrigger,
      currency: input.currency,
      grossAmount: amounts.grossAmount,
      commissionRateBps: rule.rateBps,
      commissionAmount: amounts.commissionAmount,
      providerNetAmount: amounts.providerNetAmount,
      status: earnedImmediately ? "EARNED" : "PENDING",
      earnedAt: earnedImmediately ? input.now : null,
    },
  });
}

export async function earnCommissionForCompletion(
  tx: Prisma.TransactionClient,
  target: CommissionTarget & { now: Date },
) {
  const entry = await findEntry(tx, target);
  if (!entry || entry.status !== "PENDING" || entry.earningTrigger !== "ON_COMPLETION") return;
  await tx.commissionEntry.updateMany({
    where: { id: entry.id, status: "PENDING" },
    data: { status: "EARNED", earnedAt: target.now },
  });
}

export async function markCommissionForCancellation(
  tx: Prisma.TransactionClient,
  target: CommissionTarget & { now: Date },
) {
  const entry = await findEntry(tx, target);
  if (!entry) return;
  if (entry.status === "PENDING") {
    await tx.commissionEntry.updateMany({
      where: { id: entry.id, status: "PENDING" },
      data: { status: "VOID" },
    });
  } else if (entry.status === "EARNED") {
    await tx.commissionEntry.updateMany({
      where: { id: entry.id, status: "EARNED" },
      data: { status: "REVERSAL_REQUIRED", reversalRequiredAt: target.now },
    });
  }
}

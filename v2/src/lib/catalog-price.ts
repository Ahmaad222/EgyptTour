import { createHash } from "node:crypto";
import { Prisma, type Tour, type TourVariant } from "@prisma/client";

type PricedTour = Tour & { variants: TourVariant[] };

export function priceForParty(price: Prisma.Decimal, basis: "PER_GROUP" | "PER_PERSON", size: number) {
  if (!Number.isSafeInteger(size) || size < 1) throw new Error("Party size must be positive.");
  return basis === "PER_PERSON" ? price.mul(size) : price;
}

export function priceSnapshot(t: PricedTour) {
  return {
    amount: t.price?.toFixed(2) ?? null, currency: t.currency, basis: t.pricingModel,
    approved: t.priceApproved, validFrom: t.validFrom?.toISOString().slice(0,10) ?? null,
    validUntil: t.validUntil?.toISOString().slice(0,10) ?? null,
    variants: t.variants.map(v => ({ label: v.label, private: v.isPrivate, extra: v.isExtra,
      amount: v.price?.toFixed(2) ?? null, currency: v.currency, basis: v.priceBasis }))
      .sort((a,b) => JSON.stringify(a).localeCompare(JSON.stringify(b))),
  };
}

export function priceVersion(t: PricedTour) {
  return createHash("sha256").update(JSON.stringify(priceSnapshot(t))).digest("hex");
}

export async function recordPriceChange(tx: Prisma.TransactionClient, actorUserId: string,
  previous: PricedTour | null, current: PricedTour, reason: string) {
  const before = previous ? priceSnapshot(previous) : null;
  const after = priceSnapshot(current);
  if (JSON.stringify(before) === JSON.stringify(after) || (!before && !after.amount && !after.variants.length)) return;
  await tx.auditLog.create({ data: {
    actorUserId, action: "CATALOG_PRICE_CHANGED", entityType: "Tour", entityId: current.id,
    agencyId: current.agencyId, metadata: { before, after, reason: reason || null },
  } });
}

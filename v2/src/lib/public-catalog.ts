import type { Prisma } from "@prisma/client";

export function publicTourFilter(now = new Date()) {
  const today = new Date(now.toISOString().slice(0,10) + "T00:00:00Z");
  return {
  priceApproved: true,
  currency: "USD",
  price: { not: null },
  pricingModel: { not: null },
  AND: [{ OR: [{ validFrom: null }, { validFrom: { lte: today } }] }, { OR: [{ validUntil: null }, { validUntil: { gte: today } }] }],
  reviewStatus: "PUBLISHED", isActive: true, agency: { status: "APPROVED" },
  OR: [{ destinationId: null }, { destination: { isActive: true } }],
} satisfies Prisma.TourWhereInput;
}

export const publicTourFields = {
  id: true, name: true, description: true, slug: true, city: true, category: true,
  imagePath: true, destinationId: true, duration: true, durationDays: true, kind: true, currency: true,
  pricingModel: true, price: true, isPrivate: true, maxPartySize: true, included: true,
  excluded: true, meetingPoint: true, agency: { select: { id: true, name: true } },
} satisfies Prisma.TourSelect;

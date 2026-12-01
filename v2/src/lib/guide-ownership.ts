import type { Prisma } from "@prisma/client";

// The historical userId index permits multiple rows. Never pick an arbitrary profile.
export function singleOwnedGuide<T>(profiles: T[]): T | null {
  if (profiles.length > 1) throw new Error("Conflict: Multiple guide profiles are linked to this account. Management review is required.");
  return profiles[0] ?? null;
}

export async function ownedGuide(db: Prisma.TransactionClient, userId: string) {
  return singleOwnedGuide(await db.guideProfile.findMany({ where: { userId }, take: 2, select: { id: true } }));
}

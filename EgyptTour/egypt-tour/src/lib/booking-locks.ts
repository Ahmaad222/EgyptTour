import type { Prisma } from "@prisma/client";

export type BookingResource = { type: "guide" | "driver" | "vehicle"; id?: string | null };

/**
 * Serialize booking creation/confirmation for shared people and vehicles across
 * both the tour-booking and transport-booking tables.
 */
export async function lockBookingResourcesWith(tx: Prisma.TransactionClient, resources: BookingResource[]) {
  const keys = [...new Set(resources.filter((resource) => resource.id).map((resource) => `${resource.type}:${resource.id}`))].sort();
  for (const key of keys) {
    await tx.$queryRaw<Array<{ locked: boolean }>>`SELECT pg_advisory_xact_lock(hashtext(${key})) IS NOT NULL AS locked`;
  }
}

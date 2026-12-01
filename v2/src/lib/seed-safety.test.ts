import { describe, expect, it, vi } from "vitest";
import type { Prisma } from "@prisma/client";
import { createDemoFixtures, initializeDestinations, provisionFirstAdmin } from "../../prisma/seed-operations";
import { demoDatabaseUrl } from "../../scripts/test-database-safety.mjs";

const asDb = (mock: object) => mock as Prisma.TransactionClient;
const url = "postgresql://localhost/egypt_tour_test?schema=public";

describe("seed safety", () => {
  it("ordinary initialization can only insert missing destinations and is repeatable", async () => {
    type Site = { slug: string; city: string; name: string; description: string };
    const historic = {
      destinations: [
        { slug: "dendera-abydos", city: "Original", name: "Retained", description: "Reviewed" },
        { slug: "pyramids-of-giza-sphinx", city: "Reviewed city", name: "Edited", description: "Edited copy" },
      ],
      translations: [{ destinationId: "legacy", locale: "ar", name: "Original" }],
      users: [{ id: "admin", platformRole: "SUPER_ADMIN" }, { id: "guide", accountType: "GUIDE" }],
      memberships: [{ userId: "guide", agencyId: "agency", role: "STAFF" }],
      workingDays: [{ guideId: "guide", weekday: 2 }],
      bookings: [{ id: "booking", finalPrice: "125.50", status: "PENDING_AGENCY" }],
      commissions: [{ bookingId: "booking", grossAmount: "125.50", providerNetAmount: "113.00" }],
      audit: [{ actorUserId: "admin", entityId: "booking" }],
    };
    const before = structuredClone(historic);
    const rows = new Map(historic.destinations.map(row => [row.slug, row]));
    // No delete/update or other model delegate is available: any such call fails this test.
    const db = asDb({ destination: { createMany: ({ data, skipDuplicates }: { data: Site[]; skipDuplicates: boolean }) => {
      expect(skipDuplicates).toBe(true);
      expect(data.some(row => row.slug === historic.destinations[1].slug)).toBe(true);
      for (const row of data) if (!rows.has(row.slug)) rows.set(row.slug, row);
    } } });
    await initializeDestinations(db);
    const first = [...rows.values()];
    expect(first.length).toBeGreaterThan(2);
    await initializeDestinations(db);
    expect([...rows.values()]).toEqual(first);
    expect(rows.get(before.destinations[1].slug)).toEqual(before.destinations[1]);
    expect(historic).toEqual(before);
  });

  it.each(["USER", "SUPER_ADMIN"])("preserves an existing %s during explicit provisioning", async role => {
    const db = asDb({ user: { findUnique: async () => ({ platformRole: role }) } });
    const call = provisionFirstAdmin(db, "fixture@example.invalid", "unused");
    if (role === "USER") await expect(call).rejects.toThrow("unused identity");
    else await expect(call).resolves.toBeUndefined();
  });

  it("does not create an additional first admin", async () => {
    const db = asDb({ user: { findUnique: async () => null, findFirst: async () => ({ id: "admin" }) } });
    await expect(provisionFirstAdmin(db, "fixture@example.invalid", "unused")).rejects.toThrow("unused identity");
  });

  it("skips existing agencies, schedules and colliding owner identities", async () => {
    let lookup = 0;
    const db = asDb({
      agency: { findUnique: async () => ++lookup === 1 ? null : { id: "historical" } },
      user: { findUnique: async () => ({ id: "existing-tourist" }), createMany: vi.fn() },
    });
    await createDemoFixtures(db, "unused");
    expect(db.user.createMany).toHaveBeenCalledWith(expect.objectContaining({ skipDuplicates: true }));
  });

  it("creates schedules with new guides and grants memberships only with new users", async () => {
    const users = vi.fn();
    const guides = vi.fn();
    let lookup = 0;
    const db = asDb({
      agency: { findUnique: async () => ++lookup === 1 ? null : { id: "existing" }, create: async () => ({ id: "new" }) },
      user: { findUnique: vi.fn().mockResolvedValueOnce(null).mockResolvedValue({ id: "colliding-staff" }),
        create: users, createMany: vi.fn() },
      guideProfile: { create: guides }, tour: { create: vi.fn() },
    });
    await createDemoFixtures(db, "unused");
    expect(users).toHaveBeenCalledTimes(1);
    expect(users.mock.calls[0][0].data.memberships.create).toEqual({ agencyId: "new", role: "OWNER" });
    expect(guides).toHaveBeenCalled();
    for (const [input] of guides.mock.calls) {
      expect(input.data.agencyId).toBe("new");
      expect(input.data.workingDays.create).toHaveLength(7);
    }
  });

  it("requires explicit demo authorization and validates the exact datasource", () => {
    const env = { DATABASE_URL: url, DATABASE_URL_TEST: url, SEED_DEMO: "true" };
    expect(demoDatabaseUrl(env)).toBe(url);
    for (const bad of [
      { SEED_DEMO: undefined }, { DATABASE_URL_TEST: undefined }, { DATABASE_URL: url + "&other=1" },
      { NODE_ENV: "production" }, { VERCEL_ENV: "preview" },
      ...[url.replace("localhost", "remote.invalid"), url.replace("_test", "_dev"), url + "&host=remote.invalid"]
        .map(target => ({ DATABASE_URL: target, DATABASE_URL_TEST: target })),
    ]) expect(() => demoDatabaseUrl({ ...env, ...bad })).toThrow();
  });
});

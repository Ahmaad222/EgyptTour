import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { PrismaClient, Prisma } from "@prisma/client";
import { randomUUID } from "node:crypto";
import { getOptionalTestDatabaseUrl, INACTIVE_TEST_DATABASE_URL } from "../../scripts/test-database-safety.mjs";
import { createBookingWithAudit } from "@/lib/booking-creation";
import { lockBookingResourcesWith } from "@/lib/booking-locks";
import { createCommissionEntry, earnCommissionForCompletion, findActiveCommissionRule, markCommissionForCancellation } from "@/lib/commission";

const testUrl = getOptionalTestDatabaseUrl();
const enabled = process.env.RUN_PG_INTEGRATION === "true";
const pgDescribe = enabled ? describe : describe.skip;
const dbName = testUrl ? new URL(testUrl).pathname.replace(/^\//, "") : "";
const prisma = new PrismaClient({ datasources: { db: { url: testUrl ?? INACTIVE_TEST_DATABASE_URL } } });
const marker = randomUUID();
const bookingIds: string[] = [];
const transportBookingIds: string[] = [];
const commissionEntryIds: string[] = [];
const commissionRuleIds: string[] = [];
let driverId = "";
let vehicleId = "";
let offeringId = "";
let userId = "";
let agencyA = "";
let agencyB = "";
let guideId = "";
let foreignGuideId = "";
let tourId = "";
let suggestionId = "";
let requestId = "";

async function createBooking(status: "PENDING_AGENCY" | "CONFIRMED", start: string, end: string, finalPrice: string | null = null) {
  const booking = await prisma.booking.create({
    data: {
      touristId: userId,
      guideId,
      agencyId: agencyA,
      tourLabel: "PostgreSQL integration test",
      startDate: new Date(`${start}T00:00:00.000Z`),
      endDate: new Date(`${end}T00:00:00.000Z`),
      groupSize: 2,
      currency: "USD",
      guidePrice: new Prisma.Decimal("100.00"),
      tourPrice: new Prisma.Decimal("0.00"),
      estimatedPrice: new Prisma.Decimal("100.00"),
      finalPrice: finalPrice ? new Prisma.Decimal(finalPrice) : null,
      status,
    },
  });
  bookingIds.push(booking.id);
  return booking;
}

pgDescribe("PostgreSQL 16 integration: booking constraints", () => {
  beforeAll(async () => {
    if (dbName !== "egypt_tour_test") throw new Error("DATABASE_URL_TEST must point to the isolated egypt_tour_test database.");
    const version = await prisma.$queryRaw<Array<{ version: string }>>`SELECT version()`;
    expect(version[0]?.version).toContain("PostgreSQL 16");
    const extension = await prisma.$queryRaw<Array<{ installed: boolean }>>`SELECT EXISTS (SELECT 1 FROM pg_extension WHERE extname = 'btree_gist') AS installed`;
    expect(extension[0]?.installed).toBe(true);

    const user = await prisma.user.create({ data: { email: `pg-${marker}@integration.local`, name: "Integration Tourist", passwordHash: "unused-test-hash" } });
    userId = user.id;
    const agencyBase = { description: "Integration fixture", phone: "+201000000000", address: "Cairo", city: "Cairo", status: "APPROVED" as const };
    const a = await prisma.agency.create({ data: { ...agencyBase, name: "Integration A", slug: `integration-a-${marker}`, email: `a-${marker}@integration.local`, licenseNumber: `A-${marker}` } });
    const b = await prisma.agency.create({ data: { ...agencyBase, name: "Integration B", slug: `integration-b-${marker}`, email: `b-${marker}@integration.local`, licenseNumber: `B-${marker}` } });
    agencyA = a.id;
    agencyB = b.id;
    const commonGuide = { name: `Guide ${marker}`, bio: "Integration guide fixture", yearsExperience: 5, languages: ["English"], cities: ["Cairo"], pricePerDay: new Prisma.Decimal("50.00"), status: "APPROVED" as const };
    const guide = await prisma.guideProfile.create({ data: { ...commonGuide, agencyId: agencyA } });
    const foreignGuide = await prisma.guideProfile.create({ data: { ...commonGuide, name: `Foreign Guide ${marker}`, agencyId: agencyB } });
    guideId = guide.id;
    foreignGuideId = foreignGuide.id;
    const driver = await prisma.driverProfile.create({
      data: {
        agencyId: agencyA,
        name: `Driver ${marker}`,
        bio: "Integration driver fixture with an approved profile.",
        yearsExperience: 6,
        licenseNumber: `DL-${marker}`,
        languages: ["English"],
        cities: ["Cairo"],
        status: "APPROVED",
        workingDays: { createMany: { data: [0,1,2,3,4,5,6].map((weekday) => ({ weekday })) } },
      },
    });
    driverId = driver.id;
    const vehicle = await prisma.vehicle.create({
      data: { agencyId: agencyA, driverId, type: "SEDAN", make: "Test", model: "Car", passengerCapacity: 4, luggageCapacity: 3, status: "APPROVED" },
    });
    vehicleId = vehicle.id;
    const offering = await prisma.transportOffering.create({
      data: {
        agencyId: agencyA, driverId, vehicleId, mode: "DRIVER_ONLY", serviceType: "AIRPORT_TRANSFER",
        title: "Integration airport transfer", description: "Approved integration transfer service fixture.",
        city: "Cairo", destinations: ["Cairo Airport"], pricingModel: "PER_TRIP", price: new Prisma.Decimal("50.00"),
        maxPassengers: 4, maxLuggage: 3, status: "APPROVED", isActive: true,
      },
    });
    offeringId = offering.id;
    const tour = await prisma.tour.create({ data: { agencyId: agencyA, city: "Cairo", kind: "TOUR", name: `Audit Tour ${marker}`, slug: `audit-tour-${marker}`, description: "Integration booking audit tour", price: new Prisma.Decimal("25.00"), duration: "1 day", durationDays: 1, isActive: true } });
    tourId = tour.id;
    const request = await prisma.guideRequest.create({ data: { touristId: userId, city: "Cairo", language: "English", startDate: new Date("2035-04-10T00:00:00.000Z"), endDate: new Date("2035-04-10T00:00:00.000Z"), groupSize: 2, interests: `Suggestion fixture ${marker}`, status: "CHOSEN" } });
    requestId = request.id;
    const suggestion = await prisma.guideSuggestion.create({ data: { requestId, guideId } });
    suggestionId = suggestion.id;
  });

  afterAll(async () => {
    if (userId) await prisma.auditLog.deleteMany({ where: { actorUserId: userId } });
    if (userId) await prisma.notification.deleteMany({ where: { userId, body: { contains: marker } } });
    if (commissionEntryIds.length) await prisma.commissionEntry.deleteMany({ where: { id: { in: commissionEntryIds } } });
    if (commissionRuleIds.length) await prisma.commissionRule.deleteMany({ where: { id: { in: commissionRuleIds } } });
    if (transportBookingIds.length) await prisma.transportBooking.deleteMany({ where: { id: { in: transportBookingIds } } });
    if (bookingIds.length) await prisma.booking.deleteMany({ where: { id: { in: bookingIds } } });
    if (offeringId) await prisma.transportOffering.deleteMany({ where: { id: offeringId } });
    if (vehicleId) await prisma.vehicle.deleteMany({ where: { id: vehicleId } });
    if (driverId) await prisma.driverProfile.deleteMany({ where: { id: driverId } });
    if (userId) await prisma.guideRequest.deleteMany({ where: { touristId: userId } });
    if (tourId) await prisma.tour.deleteMany({ where: { id: tourId } });
    if (guideId || foreignGuideId) await prisma.guideProfile.deleteMany({ where: { id: { in: [guideId, foreignGuideId].filter(Boolean) } } });
    if (agencyA || agencyB) await prisma.agency.deleteMany({ where: { id: { in: [agencyA, agencyB].filter(Boolean) } } });
    if (userId) await prisma.user.deleteMany({ where: { id: userId } });
    await prisma.$disconnect();
  });

  it("reserves guide dates for pending requests as well as confirmed bookings", async () => {
    await createBooking("CONFIRMED", "2032-06-10", "2032-06-12", "110.00");
    await expect(createBooking("CONFIRMED", "2032-06-12", "2032-06-13", "120.00")).rejects.toThrow();
    await createBooking("CONFIRMED", "2032-06-13", "2032-06-15", "120.00");
    await expect(createBooking("PENDING_AGENCY", "2032-06-11", "2032-06-14")).rejects.toThrow();
    await createBooking("PENDING_AGENCY", "2032-06-16", "2032-06-17");
  });

  it("rejects a booking whose guide and agency composite key disagree", async () => {
    await expect(prisma.booking.create({
      data: {
        touristId: userId,
        guideId: foreignGuideId,
        agencyId: agencyA,
        tourLabel: "Invalid cross-agency test",
        startDate: new Date("2033-01-01T00:00:00.000Z"),
        endDate: new Date("2033-01-01T00:00:00.000Z"),
        guidePrice: 50,
        estimatedPrice: 50,
      },
    })).rejects.toThrow();
  });

  it("allows only one concurrent overlapping confirmation", async () => {
    const first = await createBooking("PENDING_AGENCY", "2034-08-04", "2034-08-06");
    const second = await createBooking("PENDING_AGENCY", "2034-08-07", "2034-08-09");
    const results = await Promise.allSettled([
      prisma.$transaction((tx) => tx.booking.updateMany({ where: { id: first.id, status: "PENDING_AGENCY" }, data: { status: "CONFIRMED", finalPrice: 120 } })),
      prisma.$transaction((tx) => tx.booking.updateMany({ where: { id: second.id, status: "PENDING_AGENCY" }, data: { status: "CONFIRMED", finalPrice: 125, startDate: new Date("2034-08-05T00:00:00.000Z"), endDate: new Date("2034-08-07T00:00:00.000Z") } })),
    ]);
    expect(results.filter((result) => result.status === "fulfilled")).toHaveLength(1);
    const rows = await prisma.booking.findMany({ where: { id: { in: [first.id, second.id] } }, select: { status: true } });
    expect(rows.filter((row) => row.status === "CONFIRMED")).toHaveLength(1);
    expect(rows.filter((row) => row.status === "PENDING_AGENCY")).toHaveLength(1);
  });

  it("acquires transaction-scoped advisory locks using Prisma-compatible result types", async () => {
    const acquired = await prisma.$transaction(async (tx) => {
      await lockBookingResourcesWith(tx, [
        { type: "vehicle", id: `vehicle-${marker}` },
        { type: "guide", id: `guide-${marker}` },
        { type: "guide", id: `guide-${marker}` },
        { type: "driver", id: null },
      ]);
      return true;
    });
    expect(acquired).toBe(true);
  });

  it("prefers provider-specific commission rules and falls back to the service default", async () => {
    const defaultRule = await prisma.commissionRule.create({
      data: {
        name: `Default tour commission ${marker}`,
        serviceType: "TOUR",
        providerType: null,
        rateBps: 500,
        earningTrigger: "ON_COMPLETION",
        isActive: true,
      },
    });
    const providerRule = await prisma.commissionRule.create({
      data: {
        name: `Agency tour commission ${marker}`,
        serviceType: "TOUR",
        providerType: "AGENCY",
        rateBps: 750,
        earningTrigger: "ON_COMPLETION",
        isActive: true,
      },
    });
    commissionRuleIds.push(defaultRule.id, providerRule.id);

    const specific = await prisma.$transaction((tx) => findActiveCommissionRule(tx, "TOUR", "AGENCY"));
    expect(specific?.id).toBe(providerRule.id);

    await prisma.commissionRule.update({ where: { id: providerRule.id }, data: { isActive: false } });
    const fallback = await prisma.$transaction((tx) => findActiveCommissionRule(tx, "TOUR", "AGENCY"));
    expect(fallback?.id).toBe(defaultRule.id);
  });

  it("snapshots commission terms, earns on completion, and flags earned cancellation for reversal", async () => {
    const rule = await prisma.commissionRule.create({
      data: {
        name: `Immutable commission snapshot ${marker}`,
        serviceType: "TOUR",
        providerType: "AGENCY",
        rateBps: 1_250,
        earningTrigger: "ON_COMPLETION",
        isActive: true,
      },
    });
    commissionRuleIds.push(rule.id);

    const booking = await createBooking("CONFIRMED", "2038-05-10", "2038-05-10", "250.00");
    const input = {
      bookingId: booking.id,
      agencyId: agencyA,
      providerType: "AGENCY" as const,
      serviceType: "TOUR" as const,
      currency: "USD",
      finalPrice: new Prisma.Decimal("250.00"),
      now: new Date("2038-05-01T00:00:00.000Z"),
    };
    const entry = await prisma.$transaction((tx) => createCommissionEntry(tx, input));
    expect(entry).not.toBeNull();
    if (!entry) throw new Error("Expected an active commission rule to create a ledger entry.");
    commissionEntryIds.push(entry.id);

    expect(entry).toMatchObject({
      bookingId: booking.id,
      ruleId: rule.id,
      ruleNameSnapshot: rule.name,
      serviceType: "TOUR",
      providerType: "AGENCY",
      commissionRateBps: 1_250,
      earningTrigger: "ON_COMPLETION",
      status: "PENDING",
    });
    expect(entry.grossAmount.toFixed(2)).toBe("250.00");
    expect(entry.commissionAmount.toFixed(2)).toBe("31.25");
    expect(entry.providerNetAmount.toFixed(2)).toBe("218.75");

    await prisma.commissionRule.update({ where: { id: rule.id }, data: { name: "Updated rule", rateBps: 2_000 } });
    const duplicate = await prisma.$transaction((tx) => createCommissionEntry(tx, input));
    expect(duplicate?.id).toBe(entry.id);
    expect(duplicate?.ruleNameSnapshot).toBe(rule.name);
    expect(duplicate?.commissionRateBps).toBe(1_250);

    await prisma.$transaction((tx) => earnCommissionForCompletion(tx, {
      bookingId: booking.id,
      now: new Date("2038-05-11T00:00:00.000Z"),
    }));
    expect((await prisma.commissionEntry.findUniqueOrThrow({ where: { id: entry.id } })).status).toBe("EARNED");

    await prisma.$transaction((tx) => markCommissionForCancellation(tx, {
      bookingId: booking.id,
      now: new Date("2038-05-12T00:00:00.000Z"),
    }));
    const reversal = await prisma.commissionEntry.findUniqueOrThrow({ where: { id: entry.id } });
    expect(reversal.status).toBe("REVERSAL_REQUIRED");
    expect(reversal.reversalRequiredAt).toEqual(new Date("2038-05-12T00:00:00.000Z"));
  });

  it("rejects overlapping active transport requests for the same driver and vehicle", async () => {
    const startAt = new Date("2037-02-10T08:00:00.000Z");
    const endAt = new Date("2037-02-10T10:00:00.000Z");
    const base = {
      touristId: userId, agencyId: agencyA, offeringId, driverId, vehicleId,
      mode: "DRIVER_ONLY" as const, serviceType: "AIRPORT_TRANSFER" as const,
      pickupAddress: "Cairo Airport", dropoffAddress: "Giza hotel",
      passengerCount: 2, luggageCount: 1, currency: "USD",
      basePrice: 50, guidePrice: 0, transportPrice: 50, estimatedPrice: 50,
      status: "PENDING_AGENCY" as const,
    };
    const first = await prisma.transportBooking.create({ data: { ...base, startAt, endAt } });
    transportBookingIds.push(first.id);
    await expect(prisma.transportBooking.create({
      data: {
        ...base,
        startAt: new Date(startAt.getTime() + 30 * 60_000),
        endAt: new Date(endAt.getTime() + 30 * 60_000),
      },
    })).rejects.toThrow();
  });

  it("creates one direct BOOKING_CREATED audit with the Tourist, booking and owning Agency", async () => {
    const booking = await prisma.$transaction((tx) => createBookingWithAudit(tx, {
      touristId: userId, guideId, agencyId: agencyA, tourLabel: `Direct ${marker}`,
      startDate: new Date("2036-02-10T00:00:00.000Z"), endDate: new Date("2036-02-11T00:00:00.000Z"),
      groupSize: 2, currency: "USD", guidePrice: 100, tourPrice: 0, estimatedPrice: 100, status: "PENDING_AGENCY",
    }, {
      actorUserId: userId, agencyId: agencyA, guideId, startDate: "2036-02-10", endDate: "2036-02-11",
      currency: "USD", estimatedPrice: "100.00", source: "DIRECT",
      notifications: [{ userId, title: "New booking request", body: `Direct booking ${marker}` }],
    }));
    bookingIds.push(booking.id);
    const events = await prisma.auditLog.findMany({ where: { action: "BOOKING_CREATED", entityType: "Booking", entityId: booking.id } });
    expect(events).toHaveLength(1);
    expect(events[0]).toMatchObject({ actorUserId: userId, entityId: booking.id, agencyId: agencyA });
    expect(events[0]?.metadata).toMatchObject({ guideId, startDate: "2036-02-10", endDate: "2036-02-11", currency: "USD", estimatedPrice: "100.00", source: "DIRECT" });
    expect(await prisma.notification.count({ where: { userId, body: `Direct booking ${marker}` } })).toBe(1);
  });

  it("records an optional Tour ID and also supports a direct booking without a Tour", async () => {
    const withTour = await prisma.$transaction((tx) => createBookingWithAudit(tx, {
      touristId: userId, guideId, agencyId: agencyA, tourId, tourLabel: `Tour ${marker}`,
      startDate: new Date("2036-03-10T00:00:00.000Z"), endDate: new Date("2036-03-10T00:00:00.000Z"),
      groupSize: 1, currency: "USD", guidePrice: 50, tourPrice: 25, estimatedPrice: 75, status: "PENDING_AGENCY",
    }, { actorUserId: userId, agencyId: agencyA, guideId, tourId, startDate: "2036-03-10", endDate: "2036-03-10", currency: "USD", estimatedPrice: 75, source: "DIRECT" }));
    bookingIds.push(withTour.id);
    expect((await prisma.auditLog.findFirstOrThrow({ where: { action: "BOOKING_CREATED", entityId: withTour.id } })).metadata).toMatchObject({ tourId, source: "DIRECT" });

    const withoutTour = await prisma.$transaction((tx) => createBookingWithAudit(tx, {
      touristId: userId, guideId, agencyId: agencyA, tourLabel: `No Tour ${marker}`,
      startDate: new Date("2036-04-10T00:00:00.000Z"), endDate: new Date("2036-04-10T00:00:00.000Z"),
      groupSize: 1, currency: "USD", guidePrice: 50, tourPrice: 0, estimatedPrice: 50, status: "PENDING_AGENCY",
    }, { actorUserId: userId, agencyId: agencyA, guideId, startDate: "2036-04-10", endDate: "2036-04-10", currency: "USD", estimatedPrice: 50, source: "DIRECT" }));
    bookingIds.push(withoutTour.id);
    expect(withoutTour.tourId).toBeNull();
    expect((await prisma.auditLog.findFirstOrThrow({ where: { action: "BOOKING_CREATED", entityId: withoutTour.id } })).metadata).not.toHaveProperty("tourId");
  });

  it("records guide-suggestion booking creation separately from suggestion selection", async () => {
    const booking = await prisma.$transaction((tx) => createBookingWithAudit(tx, {
      touristId: userId, guideId, agencyId: agencyA, guideSuggestionId: suggestionId, tourId,
      tourLabel: `Suggested ${marker}`, startDate: new Date("2035-04-10T00:00:00.000Z"), endDate: new Date("2035-04-10T00:00:00.000Z"),
      groupSize: 2, currency: "USD", guidePrice: 50, tourPrice: 25, estimatedPrice: 75, status: "PENDING_AGENCY",
    }, { actorUserId: userId, agencyId: agencyA, guideId, tourId, startDate: "2035-04-10", endDate: "2035-04-10", currency: "USD", estimatedPrice: 75, source: "GUIDE_SUGGESTION" }));
    bookingIds.push(booking.id);
    expect((await prisma.auditLog.findFirstOrThrow({ where: { action: "BOOKING_CREATED", entityId: booking.id } })).metadata).toMatchObject({ guideId, tourId, source: "GUIDE_SUGGESTION" });
    expect(await prisma.auditLog.count({ where: { action: "GUIDE_SUGGESTION_SELECTED", entityId: requestId } })).toBe(0);
  });

  it("rolls back Booking and Notifications when the real AuditLog insert fails", async () => {
    const label = `Rollback ${marker}`;
    await expect(prisma.$transaction((tx) => createBookingWithAudit(tx, {
      touristId: userId, guideId, agencyId: agencyA, tourLabel: label,
      startDate: new Date("2037-01-10T00:00:00.000Z"), endDate: new Date("2037-01-10T00:00:00.000Z"),
      groupSize: 1, currency: "USD", guidePrice: 50, tourPrice: 0, estimatedPrice: 50, status: "PENDING_AGENCY",
    }, {
      actorUserId: `missing-${marker}`, agencyId: agencyA, guideId, startDate: "2037-01-10", endDate: "2037-01-10",
      currency: "USD", estimatedPrice: 50, source: "DIRECT",
      notifications: [{ userId, title: "New booking request", body: label }],
    }))).rejects.toThrow();
    expect(await prisma.booking.count({ where: { tourLabel: label } })).toBe(0);
    expect(await prisma.notification.count({ where: { userId, body: label } })).toBe(0);
    const creationEvents = await prisma.auditLog.findMany({ where: { action: "BOOKING_CREATED", entityType: "Booking", actorUserId: userId } });
    expect(creationEvents.filter((event) => (event.metadata as { startDate?: string } | null)?.startDate === "2037-01-10")).toHaveLength(0);
  });
});

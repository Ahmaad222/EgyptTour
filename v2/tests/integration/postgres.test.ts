import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { PrismaClient, Prisma } from "@prisma/client";
import { randomUUID } from "node:crypto";
import { getOptionalTestDatabaseUrl, INACTIVE_TEST_DATABASE_URL } from "../../scripts/test-database-safety.mjs";
import { errorResponse } from "@/lib/http";
import { createBookingWithAudit } from "@/lib/booking-creation";

const testUrl = getOptionalTestDatabaseUrl();
const enabled = process.env.RUN_PG_INTEGRATION === "true";
const pgDescribe = enabled ? describe : describe.skip;
const dbName = testUrl ? new URL(testUrl).pathname.replace(/^\//, "") : "";
const prisma = new PrismaClient({ datasources: { db: { url: testUrl ?? INACTIVE_TEST_DATABASE_URL } } });
const marker = randomUUID();
const bookingIds: string[] = [];
let userId = "";
let agencyA = "";
let agencyB = "";
let guideId = "";
let foreignGuideId = "";
let tourId = "";
let suggestionId = "";
let requestId = "";

async function createBooking(status: "PENDING_AGENCY" | "CONFIRMED" | "COMPLETED", start: string, end: string, finalPrice: string | null = null) {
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
    if (bookingIds.length) await prisma.booking.deleteMany({ where: { id: { in: bookingIds } } });
    if (userId) await prisma.guideRequest.deleteMany({ where: { touristId: userId } });
    if (tourId) await prisma.tour.deleteMany({ where: { id: tourId } });
    if (guideId || foreignGuideId) await prisma.guideProfile.deleteMany({ where: { id: { in: [guideId, foreignGuideId].filter(Boolean) } } });
    if (agencyA || agencyB) await prisma.agency.deleteMany({ where: { id: { in: [agencyA, agencyB].filter(Boolean) } } });
    if (userId) await prisma.user.deleteMany({ where: { id: userId } });
    await prisma.$disconnect();
  });

  it("enforces inclusive overlap for confirmed dates and rejects pending overlaps", async () => {
    await createBooking("CONFIRMED", "2032-06-10", "2032-06-12", "110.00");
    await expect(createBooking("CONFIRMED", "2032-06-12", "2032-06-13", "120.00")).rejects.toThrow();
    await createBooking("CONFIRMED", "2032-06-13", "2032-06-15", "120.00");
    await expect(createBooking("PENDING_AGENCY", "2032-06-11", "2032-06-14")).rejects.toThrow();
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

  it("allows only one concurrent pending reservation and reports the conflict", async () => {
    const results = await Promise.allSettled([
      createBooking("PENDING_AGENCY", "2034-08-04", "2034-08-06"),
      createBooking("PENDING_AGENCY", "2034-08-06", "2034-08-07"),
    ]);
    expect(results.filter(result => result.status === "fulfilled")).toHaveLength(1);
    const failure = results.find(result => result.status === "rejected");
    if (!failure || failure.status !== "rejected") throw new Error("Expected an exclusion constraint failure");
    const response = errorResponse(failure.reason);
    expect(response.status).toBe(409);
    expect((await response.json()).error).toContain("guide is reserved");
  });

  it("releases dates on cancellation and rejection", async () => {
    for (const status of ["CANCELLED", "REJECTED"] as const) {
      const booking = await createBooking("PENDING_AGENCY", "2034-09-01", "2034-09-02");
      await prisma.booking.update({ where: { id: booking.id }, data: { status } });
    }
    await createBooking("CONFIRMED", "2034-09-01", "2034-09-02", "100");
  });

  it("imports private research idempotently and preserves existing users and bookings", async () => {
    const { importCatalog } = await import("../../scripts/import-catalog.mjs");
    const { publicTourFilter, publicTourFields } = await import("@/lib/public-catalog");
    const name = "Research " + marker;
    const sample = { title: "Observation", destination_page: name, source_listing_url: "https://example.test/region",
      price_from: 18, price_currency: "EUR", observed_on: "2026-11-30", price_basis: "starting_price" };
    const pack = { metadata: { captured_on: sample.observed_on }, destinations: [{ destination: name }],
      regions: [{ region: name }], navigation_categories: [{ group: marker, rank: 1, label: name }],
      attractions_from_user_screenshot: [{ attraction: name }], multi_day_package_examples: [],
      observed_top_listings: [{ ...sample, title: marker + " A" }, { ...sample, title: marker + " B" }] };
    const booking = await createBooking("COMPLETED", "2039-01-01", "2039-01-02", "125");
    const user = await prisma.user.findUniqueOrThrow({ where: { id: userId } });
    expect((await importCatalog(prisma, pack)).benchmarks.count).toBe(2);
    expect((await importCatalog(prisma, pack)).benchmarks.count).toBe(0);
    const region = await prisma.catalogRegion.findUniqueOrThrow({ where: { name } });
    const destination = await prisma.destination.findFirstOrThrow({ where: { name } });
    await prisma.destination.update({ where: { id: destination.id }, data: { regionId: region.id, isActive: true } });
    const tour = await prisma.tour.update({ where: { id: tourId }, data: {
      destinationId: destination.id,
      categoryId: (await prisma.tourCategory.create({ data: { name } })).id,
    }, include: { catalogCategory: true, destination: true } });
    expect(tour.catalogCategory?.name).toBe(name);
    expect(tour.destination?.regionId).toBe(region.id);
    const where = { ...publicTourFilter(), id: tourId };
    expect(await prisma.tour.findFirst({ where })).toBeNull();
    await prisma.tour.update({ where: { id: tourId }, data: { reviewStatus: "PUBLISHED", priceApproved: true } });
    const published = await prisma.tour.findFirstOrThrow({ where, select: publicTourFields });
    expect(published).not.toHaveProperty("benchmarks");
    expect(await prisma.user.findUnique({ where: { id: userId } })).toEqual(user);
    expect(await prisma.booking.findUnique({ where: { id: booking.id } })).toEqual(booking);
  });

  it("maps every replayed public column into Prisma", async () => {
    const columns = await prisma.$queryRaw<{ table_name: string; column_name: string }[]>`
      SELECT table_name, column_name FROM information_schema.columns
      WHERE table_schema = 'public' AND table_name <> '_prisma_migrations'`;
    const expected = Prisma.dmmf.datamodel.models.flatMap(model => model.fields
      .filter(field => field.kind !== "object")
      .map(field => (model.dbName ?? model.name) + "." + (field.dbName ?? field.name)));
    expect(columns.map(col => col.table_name + "." + col.column_name).sort()).toEqual(expected.sort());
  });

  it("preserves SQL enum values, resource exclusions and historical guide nullability", async () => {
    const enums = await prisma.$queryRaw<{ name: string; value: string }[]>`
      SELECT t.typname AS name, e.enumlabel AS value FROM pg_enum e JOIN pg_type t ON t.oid = e.enumtypid
      WHERE t.typnamespace = 'public'::regnamespace`;
    expect(enums.map(e => e.name + "." + e.value).sort()).toEqual(
      Prisma.dmmf.datamodel.enums.flatMap(e => e.values.map(v => e.name + "." + v.name)).sort()
    );
    const exclusions = await prisma.$queryRaw<{ name: string }[]>`
      SELECT conname AS name FROM pg_constraint WHERE connamespace = 'public'::regnamespace AND contype = 'x'`;
    expect(exclusions.map(e => e.name).sort()).toEqual([
      "booking_no_overlap_active", "booking_vehicle_no_overlap_active", "transport_booking_driver_no_overlap",
      "transport_booking_guide_no_overlap", "transport_booking_vehicle_no_overlap",
    ]);
    const arrays = await prisma.$queryRaw<{ name: string }[]>`
      SELECT column_name AS name FROM information_schema.columns WHERE table_schema = 'public'
      AND table_name = 'GuideProfile' AND column_name IN ('languages','cities') AND is_nullable = 'YES'`;
    expect(arrays.map(a => a.name).sort()).toEqual(["cities", "languages"]);
  });

  it("preserves confirmed booking and commission snapshots across a conflicting request", async () => {
    const booking = await createBooking("CONFIRMED", "2038-02-01", "2038-02-03", "125.50");
    const entry = await prisma.commissionEntry.create({ data: {
      id: randomUUID(), bookingId: booking.id, agencyId: agencyA, providerType: "AGENCY", serviceType: "TOUR",
      ruleNameSnapshot: "Historical terms", calculationBase: "FINAL_PRICE", earningTrigger: "ON_CONFIRMATION",
      grossAmount: "125.50", commissionRateBps: 1000, commissionAmount: "12.55", providerNetAmount: "112.95",
      status: "EARNED", updatedAt: new Date(),
    } });
    try {
      await expect(createBooking("PENDING_AGENCY", "2038-02-03", "2038-02-04")).rejects.toThrow();
      expect(await prisma.booking.findUniqueOrThrow({ where: { id: booking.id } })).toEqual(booking);
      expect(await prisma.commissionEntry.findUniqueOrThrow({ where: { id: entry.id } })).toEqual(entry);
    } finally {
      await prisma.commissionEntry.delete({ where: { id: entry.id } });
    }
  });

  it("permits adjacent transport reservations but rejects an overlapping interval", async () => {
    const updatedAt = new Date();
    const vehicleId = randomUUID();
    const offeringId = randomUUID();
    const base = { agencyId: agencyA, guideId, updatedAt };
    const trip = { ...base, vehicleId, offeringId, touristId: userId, mode: "GUIDE_AS_DRIVER" as const,
      serviceType: "GUIDED_DAY" as const, pickupAddress: "A", dropoffAddress: "B", passengerCount: 1,
      basePrice: 10, transportPrice: 10, estimatedPrice: 10 };
    const at = (hour: number) => new Date(Date.UTC(2038, 2, 1, hour));
    try {
      await prisma.vehicle.create({ data: { ...base, id: vehicleId, type: "SEDAN", make: "Test", model: "Test",
        passengerCapacity: 2, luggageCapacity: 1 } });
      await prisma.transportOffering.create({ data: { ...base, id: offeringId, vehicleId, mode: trip.mode,
        serviceType: trip.serviceType, title: "Fixture", description: "Fixture", city: "Cairo", price: 10, maxPassengers: 2 } });
      for (const hour of [9, 10]) {
        await prisma.transportBooking.create({ data: { ...trip, id: randomUUID(), startAt: at(hour), endAt: at(hour + 1) } });
      }
      await expect(prisma.transportBooking.create({ data: { ...trip, id: randomUUID(), startAt: at(9), endAt: at(11) } })).rejects.toThrow();
    } finally {
      await prisma.transportBooking.deleteMany({ where: { offeringId } });
      await prisma.transportOffering.deleteMany({ where: { id: offeringId } });
      await prisma.vehicle.deleteMany({ where: { id: vehicleId } });
    }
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

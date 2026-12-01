import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { pathToFileURL } from "node:url";
import { PrismaClient } from "@prisma/client";
import { requireTestDatabaseUrl } from "./test-database-safety.mjs";

const themes = [
  [/snorkel|dolphin|diving|reef/i, "Marine discovery"],
  [/pyramid|sphinx/i, "Ancient monuments"],
  [/temple|tomb|valley of the kings/i, "Archaeology"],
  [/museum/i, "Museum visit"],
  [/desert|oasis|safari/i, "Desert landscapes"],
  [/boat|cruise|sailing/i, "Water journeys"],
  [/transfer|airport/i, "Travel connections"],
];
const slug = name => name.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

export function observations(pack) {
  const rows = [
    ...pack.observed_top_listings.map(row => ({
      type: "listing", title: row.title, place: row.destination_page, url: row.source_listing_url,
      detail: row.activity_detail_url, date: row.observed_on, price: row.price_from,
      original: row.original_price_if_discounted, currency: row.price_currency, basis: row.price_basis, duration: row.duration,
    })),
    ...pack.multi_day_package_examples.map(row => ({
      type: "package", title: row.title, place: null, url: row.source_url, detail: null,
      date: pack.metadata.captured_on, price: row.price_from, original: row.original_price,
      currency: row.currency, basis: null, duration: row.duration_days == null ? null : String(row.duration_days) + " days",
    })),
  ];
  const titles = new Map();
  for (const row of rows) titles.set(row.title, (titles.get(row.title) ?? 0) + 1);
  const occurrences = new Map();
  return rows.map(row => {
    const fingerprint = createHash("sha256").update(JSON.stringify([row.type, row.date, row.url, row.title, row.detail])).digest("hex");
    const occurrence = (occurrences.get(fingerprint) ?? 0) + 1;
    occurrences.set(fingerprint, occurrence);
    const theme = themes.find(([pattern]) => pattern.test(row.title))?.[1] ?? "Local experiences";
    return {
      id: fingerprint + "-" + occurrence, sampleType: row.type, source: "GetYourGuide",
      workingTitle: [row.place ?? "Egypt", theme, fingerprint.slice(0, 6)].join(" · "),
      possibleDuplicate: titles.get(row.title) > 1, destinationName: row.place,
      sourceUrl: row.url, activityUrl: row.detail, capturedOn: new Date(row.date),
      amount: row.price ?? null, originalAmount: row.original ?? null, currency: row.currency,
      priceBasis: row.basis, observedDuration: row.duration,
    };
  });
}

export async function importCatalog(db, pack) {
  const samples = observations(pack);
  return db.$transaction(async tx => {
    const regions = await tx.catalogRegion.createMany({ data: pack.regions.map(r => ({ name: r.region })), skipDuplicates: true });
    const destinations = await tx.destination.createMany({ data: pack.destinations.map(r => ({
      slug: slug(r.destination), name: r.destination, city: r.destination, description: "", isActive: false,
    })), skipDuplicates: true });
    const attractions = await tx.attraction.createMany({ data: pack.attractions_from_user_screenshot.map(r => ({
      slug: slug(r.attraction), name: r.attraction, reviewStatus: "NEEDS_ADMIN_REVIEW",
    })), skipDuplicates: true });
    const navigation = await tx.catalogNavigationEntry.createMany({ data: pack.navigation_categories.map(r => ({
      group: r.group, position: r.rank, label: r.label,
    })), skipDuplicates: true });
    const benchmarks = await tx.competitorBenchmark.createMany({ data: samples, skipDuplicates: true });
    // Curated concepts require a distinct venue and activity on one destination page.
    // A page URL or a repeated title cannot identify an individual product.
    const concepts = [
      { place: "Cairo", match: /entry ticket.*grand egyptian museum/i, name: "Cairo museum discovery · the Grand Egyptian Museum" },
      { place: "Aswan", match: /philae temple guided half-day/i, name: "Aswan archaeology · the sanctuary at Philae" },
      { place: "Nubian Village Aswan", match: /philae.*motorboat.*nubian village/i, name: "Aswan waterways · Philae and the Nubian village" },
    ];
    let drafts = 0;
    for (const concept of concepts) {
      const matches = pack.observed_top_listings.flatMap((r,i) => r.destination_page === concept.place && concept.match.test(r.title) ? [samples[i]] : []);
      if (matches.length !== 1 || matches[0].possibleDuplicate) continue;
      const ref = matches[0];
      const existing = await tx.competitorBenchmark.findUniqueOrThrow({ where: { id: ref.id } });
      if (existing.tourId) continue;
      const destination = await tx.destination.findUniqueOrThrow({ where: { slug: slug(concept.place) } });
      const candidate = await tx.tour.create({ data: { name: concept.name, description: "", slug: slug(concept.name),
        destinationId: destination.id, city: destination.city, reviewStatus: "NEEDS_ADMIN_REVIEW", price: null,
        currency: null, category: null, durationDays: null, maxPartySize: null, isPrivate: null, pricingModel: null } });
      await tx.competitorBenchmark.update({ where: { id: ref.id, tourId: null }, data: { tourId: candidate.id } });
      drafts++;
    }
    return { regions, destinations, attractions, navigation, benchmarks, drafts };
  }, { timeout: 60000 });
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const target = requireTestDatabaseUrl(process.env);
  if (process.env.VERCEL_ENV || target !== process.env.DATABASE_URL ||
      [...new URL(target).searchParams.keys()].some(key => key !== "schema")) {
    throw new Error("Catalog import requires matching disposable local test targets.");
  }
  const pack = JSON.parse((await readFile(process.argv[2], "utf8")).replace(/^\uFEFF/, ""));
  const db = new PrismaClient({ datasourceUrl: target });
  try { console.log(await importCatalog(db, pack)); } finally { await db.$disconnect(); }
}

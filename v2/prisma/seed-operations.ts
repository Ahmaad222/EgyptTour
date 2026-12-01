import type { Prisma } from "@prisma/client";
import { DESTINATIONS, TOURS } from "../src/data/destinations";

type Db = Prisma.TransactionClient;
const agencies = [
  { slug: "nile-horizon-tours", name: "Nile Horizon Tours", city: "Luxor", email: "owner@nilehorizon.local", status: "APPROVED" as const },
  { slug: "pharaohs-path", name: "Pharaoh’s Path", city: "Cairo & Giza", email: "owner@pharaohspath.local", status: "APPROVED" as const },
  { slug: "nubian-gate-travel", name: "Nubian Gate Travel", city: "Aswan", email: "owner@nubiangate.local", status: "APPROVED" as const },
  { slug: "delta-discovery", name: "Delta Discovery", city: "Cairo & Giza", email: "owner@deltadiscovery.local", status: "PENDING" as const },
];
const guides = [
  { agency: "nile-horizon-tours", name: "Mariam Hassan", languages: ["English", "French"], cities: ["Cairo & Giza", "Luxor"], price: "80.00", years: 9, bio: "Egyptologist who makes Pharaonic history easy to follow." },
  { agency: "nile-horizon-tours", name: "Omar Fathy", languages: ["English", "German"], cities: ["Luxor", "Aswan", "Nile cruises"], price: "75.00", years: 12, bio: "Nile cruise specialist with 12 years on the river." },
  { agency: "pharaohs-path", name: "Hossam Adel", languages: ["English", "Spanish"], cities: ["Cairo & Giza", "Upper Egypt"], price: "70.00", years: 7, bio: "Pyramids, Saqqara and Old Cairo at a relaxed pace." },
  { agency: "pharaohs-path", name: "Laila Samir", languages: ["English", "Italian", "Arabic"], cities: ["Luxor", "Upper Egypt"], price: "85.00", years: 10, bio: "Temples and tombs of Upper Egypt, great with families." },
  { agency: "nubian-gate-travel", name: "Ahmed Abdel-Nour", languages: ["English", "Arabic"], cities: ["Aswan", "Nile cruises"], price: "65.00", years: 8, bio: "Born in Aswan, shares Nubian culture and food." },
  { agency: "nubian-gate-travel", name: "Salma Youssef", languages: ["English", "Russian"], cities: ["Cairo & Giza", "Aswan"], price: "72.00", years: 5, bio: "Photography-friendly tours at quiet hours." },
];
const tourAgency: Record<string,string> = { "Cairo & Giza":"pharaohs-path", "Upper Egypt":"pharaohs-path", Luxor:"nile-horizon-tours", "Nile cruises":"nile-horizon-tours", Aswan:"nubian-gate-travel" };

const staffEmail = "staff@nilehorizon.local";
const touristEmail = "emma@tourist.local";

function slugify(name: string) {
  return name.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

export async function initializeDestinations(db: Db) {
  await db.destination.createMany({
    data: DESTINATIONS.map(site => ({ ...site, slug: slugify(site.name) })),
    skipDuplicates: true,
  });
}

export async function provisionFirstAdmin(db: Db, email: string, passwordHash: string) {
  const existing = await db.user.findUnique({ where: { email }, select: { platformRole: true } });
  if (existing?.platformRole === "SUPER_ADMIN") return;
  if (existing || await db.user.findFirst({ where: { platformRole: "SUPER_ADMIN" }, select: { id: true } })) {
    throw new Error("First-admin provisioning requires an unused identity and no existing administrator.");
  }
  await db.user.create({ data: { email, name: "Platform Admin", platformRole: "SUPER_ADMIN", passwordHash, emailVerifiedAt: new Date() } });
}

export async function createDemoFixtures(db: Db, passwordHash: string) {
  // Only IDs returned by creates in this transaction may receive fixture children.
  const createdAgencies = new Map<string, string>();
  for (const agency of agencies) {
    if (await db.agency.findUnique({ where: { slug: agency.slug }, select: { id: true } })) continue;
    if (await db.user.findUnique({ where: { email: agency.email }, select: { id: true } })) continue;
    const created = await db.agency.create({ data: {
      ...agency, phone: "+20 100 000 0000", address: agency.city + ", Egypt",
      licenseNumber: "LIC-" + agency.slug.toUpperCase().replace(/-/g, "").slice(0, 6),
      approvedAt: agency.status === "APPROVED" ? new Date() : null,
    } });
    await db.user.create({ data: {
      email: agency.email, name: agency.name + " owner", accountType: "AGENCY", passwordHash, emailVerifiedAt: new Date(),
      memberships: { create: { agencyId: created.id, role: "OWNER" } },
    } });
    createdAgencies.set(agency.slug, created.id);
  }
  const staffAgencyId = createdAgencies.get("nile-horizon-tours");
  if (staffAgencyId && !await db.user.findUnique({ where: { email: staffEmail }, select: { id: true } })) {
    await db.user.create({ data: {
      email: staffEmail, name: "Nile Horizon staff", accountType: "AGENCY", passwordHash, emailVerifiedAt: new Date(),
      memberships: { create: { agencyId: staffAgencyId, role: "STAFF" } },
    } });
  }
  for (const guide of guides) {
    const agencyId = createdAgencies.get(guide.agency);
    if (!agencyId) continue;
    await db.guideProfile.create({ data: {
      agencyId, name: guide.name, bio: guide.bio, yearsExperience: guide.years,
      languages: guide.languages, cities: guide.cities, pricePerDay: guide.price, currency: "USD", status: "APPROVED",
      workingDays: { create: [0, 1, 2, 3, 4, 5, 6].map(weekday => ({ weekday })) },
    } });
  }
  for (const tour of TOURS) {
    const agencyId = createdAgencies.get(tourAgency[tour.city]);
    if (!agencyId) continue;
    const nights = tour.duration.match(/(\d+) nights?/);
    await db.tour.create({ data: {
      agencyId, slug: slugify(tour.name), city: tour.city, kind: tour.kind, name: tour.name,
      description: tour.description, price: tour.priceUsd, currency: "USD", duration: tour.duration,
      durationDays: nights ? Number(nights[1]) + 1 : 1,
    } });
  }
  await db.user.createMany({ data: [{ email: touristEmail, name: "Emma Clarke", nationality: "United Kingdom",
    passwordHash, emailVerifiedAt: new Date() }], skipDuplicates: true });
}

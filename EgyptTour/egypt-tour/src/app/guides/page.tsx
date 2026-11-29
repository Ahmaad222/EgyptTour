import Link from "next/link";
import { Prisma } from "@prisma/client";
import { connection } from "next/server";
import { Header } from "@/components/header";
import { GuideCard } from "@/components/marketplace-cards";
import { prisma } from "@/lib/prisma";

export const instant = false;

type GuideFilters = { city?: string; language?: string; date?: string; minExperience?: string; maxDailyPrice?: string; hasCar?: string; sort?: string };

export default async function GuidesPage({ searchParams }: { searchParams: Promise<GuideFilters> }) {
  await connection();
  const filters = await searchParams;
  const minExperience = Number(filters.minExperience || 0);
  const maxDailyPrice = Number(filters.maxDailyPrice || 0);
  const date = filters.date && /^\d{4}-\d{2}-\d{2}$/.test(filters.date) ? new Date(`${filters.date}T00:00:00.000Z`) : null;
  const where: Prisma.GuideProfileWhereInput = {
    status: "APPROVED",
    agency: { status: "APPROVED" },
    ...(filters.city ? { cities: { has: filters.city } } : {}),
    ...(filters.language ? { languages: { has: filters.language } } : {}),
    ...(minExperience > 0 ? { yearsExperience: { gte: minExperience } } : {}),
    ...(maxDailyPrice > 0 ? { pricePerDay: { lte: maxDailyPrice } } : {}),
    ...(filters.hasCar === "1" ? { transportOfferings: { some: { mode: "GUIDE_AS_DRIVER", serviceType: "GUIDED_DAY", isActive: true, status: "APPROVED", vehicle: { status: "APPROVED" } } } } : {}),
    ...(date ? { workingDays: { some: { weekday: date.getUTCDay() } }, blockedDates: { none: { date } } } : {}),
  };
  type GuideWithCarOptions = Prisma.GuideProfileGetPayload<{ include: { agency: true; transportOfferings: { select: { id: true } } } }>;
  let guides: GuideWithCarOptions[] = [];
  let allGuides: { cities: string[]; languages: string[] }[] = [];
  let available = true;
  try {
    const orderBy: Prisma.GuideProfileOrderByWithRelationInput[] = filters.sort === "experience"
      ? [{ yearsExperience: "desc" }, { name: "asc" }]
      : filters.sort === "price-low"
        ? [{ pricePerDay: "asc" }, { name: "asc" }]
        : filters.sort === "price-high"
          ? [{ pricePerDay: "desc" }, { name: "asc" }]
          : [{ name: "asc" }];
    [guides, allGuides] = await Promise.all([
      prisma.guideProfile.findMany({ where, include: { agency: true, transportOfferings: { where: { mode: "GUIDE_AS_DRIVER", serviceType: "GUIDED_DAY", isActive: true, status: "APPROVED", vehicle: { status: "APPROVED" } }, select: { id: true } } }, orderBy }),
      prisma.guideProfile.findMany({ where: { status: "APPROVED", agency: { status: "APPROVED" } }, select: { cities: true, languages: true } }),
    ]);
  } catch { available = false; }
  const cities = [...new Set(allGuides.flatMap((guide) => guide.cities))].sort((a, b) => a.localeCompare(b));
  const languages = [...new Set(allGuides.flatMap((guide) => guide.languages))].sort((a, b) => a.localeCompare(b));
  if (filters.city && !cities.includes(filters.city)) cities.unshift(filters.city);
  if (filters.language && !languages.includes(filters.language)) languages.unshift(filters.language);

  return <>
    <Header />
    <main className="page-shell page-shell--wide guides-marketplace">
      <div className="page-intro-block"><p className="eyebrow">MEET EGYPT THROUGH LOCAL EXPERTS</p><h1 className="page-title">Find your private tour guide.</h1><p className="page-intro">Explore licensed local specialists, compare their experience and languages, and contact the guide or team that fits your trip.</p></div>
      <form className="filter-panel filter-panel--marketplace" action="/guides" method="get">
        <label><span>DESTINATION</span><select name="city" defaultValue={filters.city ?? ""}><option value="">All destinations</option>{cities.map((city) => <option key={city}>{city}</option>)}</select></label>
        <label><span>DATE</span><input name="date" type="date" defaultValue={filters.date ?? ""}/></label>
        <label><span>LANGUAGE</span><select name="language" defaultValue={filters.language ?? ""}><option value="">Any language</option>{languages.map((language) => <option key={language}>{language}</option>)}</select></label>
        <label><span>MIN. EXPERIENCE</span><select name="minExperience" defaultValue={filters.minExperience ?? ""}><option value="">Any experience</option><option value="3">3+ years</option><option value="5">5+ years</option><option value="10">10+ years</option><option value="15">15+ years</option></select></label>
        <label><span>MAX DAILY GUIDE FEE · USD</span><input name="maxDailyPrice" type="number" min="0" step="1" defaultValue={filters.maxDailyPrice ?? ""} placeholder="Any price"/></label>
        <label><span>PRIVATE CAR</span><select name="hasCar" defaultValue={filters.hasCar ?? ""}><option value="">Any guide</option><option value="1">Guide with own car</option></select></label>
        <label><span>SORT BY</span><select name="sort" defaultValue={filters.sort ?? "recommended"}><option value="recommended">Recommended</option><option value="experience">Most experienced</option><option value="price-low">Price: low to high</option><option value="price-high">Price: high to low</option></select></label>
        <div className="filter-actions"><button className="button button-dark" type="submit">Find local guides <span aria-hidden="true">↗</span></button><Link className="filter-reset" href="/guides">Reset filters</Link></div>
      </form>
      {available && <div className="results-bar"><p>{guides.length} {guides.length === 1 ? "guide" : "guides"} {filters.city ? `in ${filters.city}` : "across Egypt"}</p>{filters.date && <span className="pill">Availability checked for {filters.date}</span>}</div>}
      {!available ? <div className="empty-state"><p>The guide catalogue is unavailable at the moment.</p></div>
        : guides.length ? <div className="guide-grid guide-grid--listing">{guides.map((guide) => <GuideCard guide={{...guide, hasCar: guide.transportOfferings.length > 0}} key={guide.id} />)}</div>
          : <div className="empty-state"><p>No approved guides match these filters yet.</p><Link className="text-link" href="/guides">Clear filters and see all guides ↗</Link></div>}
      <section className="marketplace-note"><p className="eyebrow">YOUR TRIP, YOUR WAY</p><h2>Not sure which guide is right for you?</h2><p>Share your dates, interests and preferred destinations. Local providers can suggest a private itinerary tailored to your party.</p><Link className="button button-dark" href="/custom-trip">Plan a custom trip <span aria-hidden="true">↗</span></Link></section>
    </main>
  </>;
}

import Link from "next/link";
import { Prisma, TourPricingModel } from "@prisma/client";
import { connection } from "next/server";
import { Header } from "@/components/header";
import { TourCard } from "@/components/marketplace-cards";
import { prisma } from "@/lib/prisma";
import { getLocale } from "@/lib/locale";

export const instant = false;

type SearchFilters = {
  city?: string; category?: string; duration?: string; language?: string;
  people?: string; pricingModel?: string; minPrice?: string; maxPrice?: string; sort?: string;
};

export default async function ToursPage({ searchParams }: { searchParams: Promise<SearchFilters> }) {
  await connection();
  const [filters, locale] = await Promise.all([searchParams, getLocale()]);
  const people = Number(filters.people || 0);
  const minPrice = Number(filters.minPrice || 0);
  const maxPrice = Number(filters.maxPrice || 0);
  const where: Prisma.TourWhereInput = {
    isActive: true,
    isPrivate: true,
    agency: { status: "APPROVED", ...(filters.language ? { guides: { some: { status: "APPROVED", languages: { has: filters.language } } } } : {}) },
    ...(filters.city ? { city: filters.city } : {}),
    ...(filters.category ? { category: filters.category } : {}),
    ...(people > 0 ? { maxPartySize: { gte: Math.min(100, people) } } : {}),
    ...(filters.pricingModel === "PER_PERSON" || filters.pricingModel === "PER_GROUP" ? { pricingModel: filters.pricingModel as TourPricingModel } : {}),
    ...(minPrice > 0 || maxPrice > 0 ? { price: { ...(minPrice > 0 ? { gte: minPrice } : {}), ...(maxPrice > 0 ? { lte: maxPrice } : {}) } } : {}),
  };
  let tours: Prisma.TourGetPayload<{ include: { agency: true; translations: true } }>[] = [];
  let cities: { city: string }[] = [];
  let categories: { category: string }[] = [];
  let languageRows: { languages: string[] }[] = [];
  let available = true;
  try {
    const orderBy: Prisma.TourOrderByWithRelationInput[] = filters.sort === "price-low"
      ? [{ price: "asc" }, { name: "asc" }]
      : filters.sort === "price-high"
        ? [{ price: "desc" }, { name: "asc" }]
        : filters.sort === "duration"
          ? [{ durationDays: "asc" }, { name: "asc" }]
          : [{ city: "asc" }, { name: "asc" }];
    [tours, cities, categories, languageRows] = await Promise.all([
      prisma.tour.findMany({ where, include: { agency: true, translations: true }, orderBy }),
      prisma.tour.findMany({ where: { isActive: true, isPrivate: true, agency: { status: "APPROVED" } }, distinct: ["city"], select: { city: true }, orderBy: { city: "asc" } }),
      prisma.tour.findMany({ where: { isActive: true, isPrivate: true, agency: { status: "APPROVED" } }, distinct: ["category"], select: { category: true }, orderBy: { category: "asc" } }),
      prisma.guideProfile.findMany({ where: { status: "APPROVED", agency: { status: "APPROVED" } }, select: { languages: true } }),
    ]);
    if (filters.duration === "multi") tours = tours.filter((tour) => tour.durationDays > 1);
    if (filters.duration === "half") tours = tours.filter((tour) => /half|½/i.test(tour.duration));
    if (filters.duration === "short") tours = tours.filter((tour) => {
      const match = tour.duration.match(/(\d+(?:\.\d+)?)\s*h(?:ours?)?/i);
      return Boolean(match && Number(match[1]) <= 3);
    });
    if (filters.duration === "full") tours = tours.filter((tour) => tour.durationDays === 1 && !/half|½|\bh(?:ours?)?\b/i.test(tour.duration));
  } catch { available = false; }
  const languages = [...new Set(languageRows.flatMap((row) => row.languages))].sort((a, b) => a.localeCompare(b));
  const title = filters.city ? `Private tours in ${filters.city}` : "Private tours across Egypt";

  return <>
    <Header />
    <main className="page-shell page-shell--wide tours-marketplace">
      <div className="page-intro-block"><p className="eyebrow">PRIVATE EXPERIENCES · LOCAL EXPERTS</p><h1 className="page-title">{title}.</h1><p className="page-intro">Choose a private experience for your own party. Compare the itinerary, guide language, duration and whether the price is per person or for the whole group.</p></div>
      <form className="filter-panel filter-panel--marketplace" action="/tours" method="get">
        <label><span>DESTINATION</span><select name="city" defaultValue={filters.city ?? ""}><option value="">All destinations</option>{cities.map((item) => <option key={item.city} value={item.city}>{item.city}</option>)}</select></label>
        <label><span>CATEGORY</span><select name="category" defaultValue={filters.category ?? ""}><option value="">All experiences</option>{categories.map((item) => <option key={item.category} value={item.category}>{item.category}</option>)}</select></label>
        <label><span>DURATION</span><select name="duration" defaultValue={filters.duration ?? ""}><option value="">Any duration</option><option value="short">Up to 3 hours</option><option value="half">Half day</option><option value="full">Full day</option><option value="multi">Multiple days</option></select></label>
        <label><span>GUIDE LANGUAGE</span><select name="language" defaultValue={filters.language ?? ""}><option value="">Any language</option>{languages.map((language) => <option key={language}>{language}</option>)}</select></label>
        <label><span>TRAVELLERS</span><input name="people" type="number" min="1" max="100" defaultValue={filters.people ?? ""} placeholder="Any group size"/></label>
        <label><span>PRICE MODEL</span><select name="pricingModel" defaultValue={filters.pricingModel ?? ""}><option value="">Any price model</option><option value="PER_PERSON">Per person</option><option value="PER_GROUP">Per private group</option></select></label>
        <label><span>MIN PRICE · USD</span><input name="minPrice" type="number" min="0" step="1" defaultValue={filters.minPrice ?? ""} placeholder="No minimum"/></label>
        <label><span>MAX PRICE · USD</span><input name="maxPrice" type="number" min="0" step="1" defaultValue={filters.maxPrice ?? ""} placeholder="No maximum"/></label>
        <label><span>SORT BY</span><select name="sort" defaultValue={filters.sort ?? "recommended"}><option value="recommended">Recommended</option><option value="price-low">Price: low to high</option><option value="price-high">Price: high to low</option><option value="duration">Duration</option></select></label>
        <div className="filter-actions"><button className="button button-dark" type="submit">Find private tours <span aria-hidden="true">↗</span></button><Link className="filter-reset" href="/tours">Reset filters</Link></div>
      </form>
      {available && <div className="results-bar"><p>{tours.length} {tours.length === 1 ? "private experience" : "private experiences"} {filters.city ? `in ${filters.city}` : "across Egypt"}</p><span className="pill">Private only</span></div>}
      {!available ? <div className="empty-state"><p>The private-tour catalogue is unavailable at the moment.</p></div>
        : tours.length ? <div className="tour-grid tour-grid--listing">{tours.map((tour) => <TourCard tour={tour} locale={locale} key={tour.id} />)}</div>
          : <div className="empty-state"><p>No private tours match these filters yet.</p><Link className="text-link" href="/tours">Clear filters and browse all private experiences ↗</Link></div>}
      <section className="marketplace-note"><p className="eyebrow">NEED SOMETHING MADE FOR YOU?</p><h2>Build a private journey around your plans.</h2><p>Tell local guides and agencies where you want to go, what you want to see and when you are travelling. Compare the offers they send back.</p><Link className="button button-dark" href="/custom-trip">Create a custom trip <span aria-hidden="true">↗</span></Link></section>
    </main>
  </>;
}

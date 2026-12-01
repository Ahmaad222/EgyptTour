import { publicTourFilter } from "@/lib/public-catalog";
import Link from "next/link";
import { Prisma } from "@prisma/client";
import { connection } from "next/server";
import { Header } from "@/components/header";
import { TourCard } from "@/components/marketplace-cards";
import { DiscoveryDirectory } from "@/components/discovery-directory";
import { prisma } from "@/lib/prisma";

export const instant = false;

export default async function ToursPage({ searchParams }: { searchParams: Promise<{ city?: string; category?: string; kind?: string; q?: string }> }) {
  await connection();
  const { city, category, kind, q } = await searchParams;
  const selectedKind = kind === "TOUR" ? ("TOUR" as const) : kind === "CRUISE" ? ("CRUISE" as const) : undefined;
  const filters: Prisma.TourWhereInput[] = [publicTourFilter()];
  if (city) filters.push({ city });
  if (category) filters.push({ category });
  if (selectedKind) filters.push({ kind: selectedKind });
  if (q?.trim()) filters.push({ OR: [
    { name: { contains: q.trim(), mode: "insensitive" } },
    { description: { contains: q.trim(), mode: "insensitive" } },
  ] });
  const where: Prisma.TourWhereInput = { AND: filters };
  let tours: Prisma.TourGetPayload<{ include: { agency: true } }>[] = [];
  let cities: { city: string | null }[] = [];
  let categories: { category: string | null }[] = [];
  let available = true;
  try {
    [tours, cities, categories] = await Promise.all([
      prisma.tour.findMany({ where, include: { agency: true }, orderBy: [{ city: "asc" }, { name: "asc" }] }),
      prisma.tour.findMany({ where: { ...publicTourFilter() }, distinct: ["city"], select: { city: true }, orderBy: { city: "asc" } }),
      prisma.tour.findMany({ where: { ...publicTourFilter() }, distinct: ["category"], select: { category: true }, orderBy: { category: "asc" } }),
    ]);
  } catch { available = false; }
  if (city && !cities.some((item) => item.city === city)) cities.unshift({ city });

  return <>
    <Header />
    <main className="page-shell page-shell--wide">
      <div className="page-intro-block"><p className="eyebrow">CURATED BY LOCAL AGENCIES</p><h1 className="page-title">Journeys with a sense of place.</h1><p className="page-intro">Explore private journeys and Nile cruises from local Egyptian agencies.</p></div>
      <DiscoveryDirectory />
      <form className="filter-panel filter-panel--compact" action="/tours" method="get">
        <label><span>SEARCH</span><input name="q" defaultValue={q ?? ""} placeholder="Journey, landmark or experience"/></label>
        <label><span>DESTINATION</span><select name="city" defaultValue={city ?? ""}><option value="">All destinations</option>{cities.filter(item => item.city).map((item) => <option key={item.city} value={item.city ?? ""}>{item.city}</option>)}</select></label>
        <label><span>CATEGORY</span><select name="category" defaultValue={category ?? ""}><option value="">All categories</option>{categories.filter(item => item.category).map((item) => <option key={item.category} value={item.category ?? ""}>{item.category}</option>)}</select></label>
        <label><span>JOURNEY TYPE</span><select name="kind" defaultValue={selectedKind ?? ""}><option value="">All types</option><option value="TOUR">Tours</option><option value="CRUISE">Nile cruises</option></select></label>
        <button className="button button-dark" type="submit">Apply filters <span aria-hidden="true">↗</span></button>
        {(city || category || selectedKind || q) && <Link className="filter-reset" href="/tours">Clear filters</Link>}
      </form>
      {available && <div className="results-bar"><p>{tours.length} {tours.length === 1 ? "journey" : "journeys"} {city ? `in ${city}` : "to explore"}</p>{city && <span className="pill">{city}</span>}{category && <span className="pill">{category}</span>}{selectedKind && <span className="pill">{selectedKind === "CRUISE" ? "Nile cruises" : "Tours"}</span>}</div>}
      {!available ? <div className="empty-state"><p>The journey catalogue is unavailable at the moment.</p></div>
        : tours.length ? <div className="tour-grid tour-grid--listing">{tours.map((tour) => <TourCard tour={tour} key={tour.id} />)}</div>
          : <div className="empty-state"><p>{city ? `No active journeys are listed for ${city} yet.` : "No active journeys are listed right now."}</p>{city && <Link className="text-link" href="/tours">Explore all journeys ↗</Link>}</div>}
    </main>
  </>;
}

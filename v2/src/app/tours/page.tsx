import { publicTourFilter } from "@/lib/public-catalog";
import Link from "next/link";
import { Prisma } from "@prisma/client";
import { connection } from "next/server";
import { Header } from "@/components/header";
import { TourCard } from "@/components/marketplace-cards";
import { prisma } from "@/lib/prisma";

export const instant = false;

export default async function ToursPage({ searchParams }: { searchParams: Promise<{ city?: string }> }) {
  await connection();
  const { city } = await searchParams;
  let tours: Prisma.TourGetPayload<{ include: { agency: true } }>[] = [];
  let cities: { city: string | null }[] = [];
  let available = true;
  try {
    [tours, cities] = await Promise.all([
      prisma.tour.findMany({ where: { ...publicTourFilter(), ...(city ? { city } : {}) }, include: { agency: true }, orderBy: [{ city: "asc" }, { name: "asc" }] }),
      prisma.tour.findMany({ where: { ...publicTourFilter() }, distinct: ["city"], select: { city: true }, orderBy: { city: "asc" } }),
    ]);
  } catch { available = false; }
  if (city && !cities.some((item) => item.city === city)) cities.unshift({ city });

  return <>
    <Header />
    <main className="page-shell page-shell--wide">
      <div className="page-intro-block"><p className="eyebrow">CURATED BY LOCAL AGENCIES</p><h1 className="page-title">Journeys with a sense of place.</h1><p className="page-intro">Explore private journeys and Nile cruises from local Egyptian agencies.</p></div>
      <form className="filter-panel filter-panel--compact" action="/tours" method="get">
        <label><span>DESTINATION</span><select name="city" defaultValue={city ?? ""}><option value="">All destinations</option>{cities.filter(item => item.city).map((item) => <option key={item.city} value={item.city ?? ""}>{item.city}</option>)}</select></label>
        <button className="button button-dark" type="submit">Apply filter <span aria-hidden="true">↗</span></button>
        {city && <Link className="filter-reset" href="/tours">Clear filter</Link>}
      </form>
      {available && <div className="results-bar"><p>{tours.length} {tours.length === 1 ? "journey" : "journeys"} {city ? `in ${city}` : "to explore"}</p>{city && <span className="pill">{city}</span>}</div>}
      {!available ? <div className="empty-state"><p>The journey catalogue is unavailable at the moment.</p></div>
        : tours.length ? <div className="tour-grid tour-grid--listing">{tours.map((tour) => <TourCard tour={tour} key={tour.id} />)}</div>
          : <div className="empty-state"><p>{city ? `No active journeys are listed for ${city} yet.` : "No active journeys are listed right now."}</p>{city && <Link className="text-link" href="/tours">Explore all journeys ↗</Link>}</div>}
    </main>
  </>;
}

import { connection } from "next/server";
import { Header } from "@/components/header";
import { DestinationCard, PlacePhoto } from "@/components/marketplace-cards";
import { prisma } from "@/lib/prisma";
import { egyptRegions } from "@/lib/egypt-discovery";
import Link from "next/link";

export const instant = false;

const regionOrder = ["Cairo & Giza", "Luxor", "Aswan", "Upper Egypt"];

export default async function DestinationsPage({ searchParams }: { searchParams: Promise<{ region?: string; city?: string }> }) {
  await connection();
  const { region, city } = await searchParams;
  const regionCities = egyptRegions.find((item) => item.name === region)?.cities;
  let places: Awaited<ReturnType<typeof prisma.destination.findMany>> = [];
  let available = true;
  try { places = await prisma.destination.findMany({ where: { isActive: true, ...(city ? { city: { contains: city, mode: "insensitive" } } : {}), ...(region ? { OR: [{ region: { equals: region, mode: "insensitive" } }, ...(regionCities?.length ? [{ city: { in: [...regionCities], mode: "insensitive" as const } }] : [])] } : {}) }, orderBy: [{ city: "asc" }, { name: "asc" }] }); }
  catch { available = false; }
  const regions = regionOrder.map((city) => ({ city, places: places.filter((place) => place.city === city) })).filter((region) => region.places.length > 0);
  const featured = places.find((place) => place.slug === "aswan-the-nile") ?? places[0];

  return <>
    <Header />
    <main className="page-shell page-shell--wide destinations-explorer">
      <section className="destination-index-hero">
        <div className="destination-index-hero__copy"><p className="eyebrow">FROM THE NILE DELTA TO NUBIA</p><h1 className="page-title">Find the Egypt that speaks to you.</h1>{region && <p className="filter-active-label">Showing {region}</p>}{city && <p className="filter-active-label">Showing {city}</p>}<p className="page-intro">Explore each destination through a visual guide, local highlights, useful planning notes and journeys listed by approved agencies.</p><div className="destination-index-hero__actions"><Link className="button button-dark" href="#destination-regions">Explore destinations <span aria-hidden="true">↓</span></Link><Link className="text-link" href="/tours">Browse journeys ↗</Link></div></div>
        {featured && <Link href={`/destinations/${featured.slug}`} className="destination-index-feature"><PlacePhoto place={featured} /><span className="destination-index-feature__shade"/><span className="destination-index-feature__copy"><small>FEATURED DESTINATION</small><strong>{featured.name}</strong><em>Open destination brochure ↗</em></span></Link>}
      </section>
      {available && <p className="result-count">{places.length} destination guides to explore{region ? ` in ${region}` : city ? ` in ${city}` : ""}</p>}
      {!available ? <div className="empty-state"><p>The destination catalogue is unavailable at the moment.</p></div>
        : places.length > 0 ? <div className="destination-regions" id="destination-regions">{regions.map((region) => <section className="destination-region" key={region.city}><div className="destination-region__heading"><div><p className="eyebrow">EXPLORE BY REGION</p><h2>{region.city}</h2></div><span>{region.places.length} {region.places.length === 1 ? "place" : "places"}</span></div><div className="destination-grid destination-grid--listing">{region.places.map((place) => <DestinationCard destination={place} key={place.id} />)}</div></section>)}</div>
          : <div className="empty-state"><p>No destinations are published yet.</p></div>}
    </main>
  </>;
}

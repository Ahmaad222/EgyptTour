import Link from "next/link";
import { Prisma } from "@prisma/client";
import { connection } from "next/server";
import { DiscoverySearch } from "@/components/discovery-search";
import { DestinationCard, GuideCard, PlacePhoto, SectionHeading, TourCard } from "@/components/marketplace-cards";
import { Header } from "@/components/header";
import { prisma } from "@/lib/prisma";
import { getLocale } from "@/lib/locale";

export const instant = false;

export default async function Home() {
  await connection();
  const locale = await getLocale();
  let guides: Prisma.GuideProfileGetPayload<{ include: { agency: true } }>[] = [];
  let destinations: Prisma.DestinationGetPayload<{ include: { translations: true } }>[] = [];
  let tours: Prisma.TourGetPayload<{ include: { agency: true; translations: true } }>[] = [];
  let allGuideFilters: { cities: string[]; languages: string[] }[] = [];
  let allTourCities: { city: string }[] = [];
  let dbReady = true;
  try {
    [guides, destinations, tours, allGuideFilters, allTourCities] = await Promise.all([
      prisma.guideProfile.findMany({ where: { status: "APPROVED", agency: { status: "APPROVED" } }, include: { agency: true }, take: 4, orderBy: { name: "asc" } }),
      prisma.destination.findMany({ where: { isActive: true }, include: { translations: true }, take: 40, orderBy: [{ sortOrder: "asc" }, { city: "asc" }, { name: "asc" }] }),
      prisma.tour.findMany({ where: { isActive: true, isPrivate: true, agency: { status: "APPROVED" } }, include: { agency: true, translations: true }, take: 12, orderBy: [{ city: "asc" }, { name: "asc" }] }),
      prisma.guideProfile.findMany({ where: { status: "APPROVED", agency: { status: "APPROVED" } }, select: { cities: true, languages: true } }),
      prisma.tour.findMany({ where: { isActive: true, isPrivate: true, agency: { status: "APPROVED" } }, distinct: ["city"], select: { city: true }, orderBy: { city: "asc" } }),
    ]);
  } catch { dbReady = false; }

  const cities = [...new Set([...allTourCities.map((item) => item.city), ...allGuideFilters.flatMap((guide) => guide.cities)])].sort((a, b) => a.localeCompare(b));
  const languages = [...new Set(allGuideFilters.flatMap((guide) => guide.languages))].sort((a, b) => a.localeCompare(b));

  // The CMS controls which destinations are featured on the homepage.
  const featuredDestinations = destinations.filter((place) => place.isFeatured).slice(0, 4);
  const destinationCards = featuredDestinations.length ? featuredDestinations : destinations.slice(0, 4);

  const seenTourCities = new Set<string>();
  const tourCards = tours.filter((tour) => {
    if (seenTourCities.has(tour.city)) return false;
    seenTourCities.add(tour.city);
    return true;
  }).slice(0, 3);

  return <>
    <Header />
    <main className="home-page">
      <section className="hero">
        <div className="hero-visual">
          <PlacePhoto place={{ city: "Giza", name: "Giza Pyramids" }} className="hero-image" priority sizes="100vw" />
          <div className="hero-image-shade" />
          <div className="hero-image-caption"><span>EGYPT · MADE PERSONAL</span><span>LOCAL KNOWLEDGE. REAL EXPERIENCES.</span></div>
        </div>
        <div className="hero-copy">
          <p className="eyebrow">EXPLORE EGYPT WITH LOCAL EXPERTS</p>
          <h1>Discover Egypt.<br /><span>Make it yours.</span></h1>
          <p className="hero-sub">Find local guides and journeys that bring you closer to the places you came to see.</p>
          <div className="hero-actions">
            <Link className="button button-dark" href="/tours">Explore journeys <span aria-hidden="true">↗</span></Link>
            <Link className="button button-ghost-light" href="/guides">Find a local guide</Link>
            <Link className="button button-ghost-light" href="/custom-trip">Build a custom trip</Link>
          </div>
        </div>
      </section>

      <section className="search-band" aria-label="Search Egypt Tour">
        <div className="search-band__intro"><p className="eyebrow">START PLANNING</p><h2>Where would you like to go?</h2></div>
        {dbReady ? <DiscoverySearch cities={cities} languages={languages} /> : <p className="empty">Search will be available when the catalogue database is connected.</p>}
      </section>

      {!dbReady && <p className="notice">Live listings are temporarily unavailable. Connect the development database to explore current guides and journeys.</p>}

      <section className="section section-destinations">
        <SectionHeading eyebrow="EXPLORE EGYPT" title="Start with a destination." href="/destinations" linkLabel="View all destinations" />
        {destinationCards.length ? <div className="destination-grid">{destinationCards.map((place) => <DestinationCard destination={place} locale={locale} key={place.id} />)}</div> : <div className="empty-state"><p>No destinations are published yet.</p><Link className="text-link" href="/tours">Explore available journeys ↗</Link></div>}
      </section>

      <section className="section section-tours">
        <SectionHeading eyebrow="FROM LOCAL PROVIDERS" title="Private journeys, shaped around you." href="/tours" linkLabel="View all journeys" />
        {tourCards.length ? <div className="tour-grid">{tourCards.map((tour) => <TourCard tour={tour} locale={locale} key={tour.id} />)}</div> : <div className="empty-state"><p>No active journeys are listed right now.</p><Link className="text-link" href="/guides">Explore local guides ↗</Link></div>}
      </section>

      <section className="guides-section">
        <div className="section guides-section__inner">
          <SectionHeading eyebrow="THE PEOPLE BEHIND THE PLACE" title="Meet the people who know Egypt." href="/guides" linkLabel="View all guides" />
          {guides.length ? <div className="guide-grid">{guides.slice(0, 3).map((guide) => <GuideCard guide={guide} key={guide.id} />)}</div> : <div className="empty-state"><p>No approved guides are available yet.</p><Link className="text-link" href="/destinations">Browse destinations ↗</Link></div>}
        </div>
      </section>

      <section className="partner-section">
        <div><p className="eyebrow">FOR TOURISM PROFESSIONALS</p><h2>Bring your local expertise<br /><span>to the world.</span></h2><p>Independent guides and travel agencies can apply to publish their own services and reach travellers planning a trip to Egypt.</p></div>
        <div className="hero-actions"><Link className="button button-light" href="/register/guide">Join as an independent guide <span aria-hidden="true">↗</span></Link><Link className="button button-ghost-light" href="/register/agency">Register an agency</Link></div>
      </section>
    </main>
  </>;
}

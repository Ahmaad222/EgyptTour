import { connection } from "next/server";
import { Header } from "@/components/header";
import { DestinationCard, PlacePhoto } from "@/components/marketplace-cards";
import { prisma } from "@/lib/prisma";
import Link from "next/link";
import { getLocale } from "@/lib/locale";
import { displayCity, t } from "@/lib/i18n";

export const instant = false;

const regionOrder = ["Cairo & Giza", "Luxor", "Aswan", "Upper Egypt"];

export default async function DestinationsPage() {
  await connection();
  const locale = await getLocale();
  let places: Awaited<ReturnType<typeof prisma.destination.findMany>> = [];
  let available = true;
  try { places = await prisma.destination.findMany({ orderBy: [{ city: "asc" }, { name: "asc" }] }); }
  catch { available = false; }
  const regions = regionOrder.map((city) => ({ city, places: places.filter((place) => place.city === city) })).filter((region) => region.places.length > 0);
  const featured = places.find((place) => place.slug === "aswan-the-nile") ?? places[0];

  return <>
    <Header />
    <main className="page-shell page-shell--wide destinations-explorer">
      <section className="destination-index-hero">
        <div className="destination-index-hero__copy"><p className="eyebrow">{t(locale, "destinations.eyebrow")}</p><h1 className="page-title">{t(locale, "destinations.title")}</h1><p className="page-intro">{t(locale, "destinations.intro")}</p><div className="destination-index-hero__actions"><Link className="button button-dark" href="#destination-regions">{t(locale, "destinations.explore")} <span aria-hidden="true">↓</span></Link><Link className="text-link" href="/tours">{t(locale, "destinations.browseJourneys")} ↗</Link></div></div>
        {featured && <Link href={`/destinations/${featured.slug}`} className="destination-index-feature"><PlacePhoto place={featured} /><span className="destination-index-feature__shade"/><span className="destination-index-feature__copy"><small>{t(locale, "common.featuredDestination")}</small><strong>{featured.name}</strong><em>{t(locale, "common.openBrochure")} ↗</em></span></Link>}
      </section>
      {available && <p className="result-count">{places.length} {t(locale, "destinations.count")}</p>}
      {!available ? <div className="empty-state"><p>{t(locale, "common.unavailable")}</p></div>
        : places.length > 0 ? <div className="destination-regions" id="destination-regions">{regions.map((region) => <section className="destination-region" key={region.city}><div className="destination-region__heading"><div><p className="eyebrow">{t(locale, "destinations.region")}</p><h2>{displayCity(locale, region.city)}</h2></div><span>{region.places.length} {region.places.length === 1 ? t(locale, "destinations.place") : t(locale, "destinations.places")}</span></div><div className="destination-grid destination-grid--listing">{region.places.map((place) => <DestinationCard destination={place} key={place.id} locale={locale} />)}</div></section>)}</div>
          : <div className="empty-state"><p>{t(locale, "common.noDestinations")}</p></div>}
    </main>
  </>;
}

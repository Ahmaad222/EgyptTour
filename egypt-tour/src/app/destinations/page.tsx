import { connection } from "next/server";
import { Header } from "@/components/header";
import { DestinationCard, PlacePhoto } from "@/components/marketplace-cards";
import { prisma } from "@/lib/prisma";
import { getLocale } from "@/lib/locale";
import Link from "next/link";

export const instant = false;

export default async function DestinationsPage() {
  await connection();
  const locale = await getLocale();
  const places = await prisma.destination.findMany({
    where: { isActive: true },
    include: { translations: true },
    orderBy: [{ sortOrder: "asc" }, { region: "asc" }, { name: "asc" }],
  });
  const regions = [...new Set(places.map((place) => place.region))].map((region) => ({
    region,
    places: places.filter((place) => place.region === region),
  }));
  const featured = places.find((place) => place.isFeatured) ?? places[0];
  const featuredName = featured?.translations.find((item) => item.locale === locale)?.name ?? featured?.name;

  return <>
    <Header />
    <main className="page-shell page-shell--wide destinations-explorer" dir={locale === "ar" ? "rtl" : "ltr"}>
      <section className="destination-index-hero">
        <div className="destination-index-hero__copy">
          <p className="eyebrow">{locale === "ar" ? "من وادي النيل إلى شواطئ البحر الأحمر" : "FROM THE NILE VALLEY TO THE RED SEA"}</p>
          <h1 className="page-title">{locale === "ar" ? "اكتشف مصر بطريقتك." : "Find the Egypt that speaks to you."}</h1>
          <p className="page-intro">{locale === "ar" ? "اكتشف المدن والمعالم والتجارب الخاصة، واختر المرشد المحلي الذي يساعدك على صنع رحلتك." : "Explore Egypt’s regions, landmarks and private experiences, then meet the local guides who can bring your plans to life."}</p>
          <div className="destination-index-hero__actions">
            <Link className="button button-dark" href="#destination-regions">{locale === "ar" ? "استكشف الوجهات" : "Explore destinations"} <span aria-hidden="true">↓</span></Link>
            <Link className="text-link" href="/tours">{locale === "ar" ? "تصفح الرحلات الخاصة ↗" : "Browse private tours ↗"}</Link>
          </div>
        </div>
        {featured && <Link href={`/destinations/${featured.slug}`} className="destination-index-feature">
          <PlacePhoto place={featured} />
          <span className="destination-index-feature__shade"/>
          <span className="destination-index-feature__copy"><small>{locale === "ar" ? "وجهة مميزة" : "FEATURED DESTINATION"}</small><strong>{featuredName}</strong><em>{locale === "ar" ? "اكتشف الوجهة ↗" : "Explore this destination ↗"}</em></span>
        </Link>}
      </section>
      <p className="result-count">{places.length} {locale === "ar" ? "وجهة وتجربة مكانية" : "destination guides and places to explore"}</p>
      {places.length ? <div className="destination-regions" id="destination-regions">
        {regions.map((region) => <section className="destination-region" key={region.region}>
          <div className="destination-region__heading"><div><p className="eyebrow">{locale === "ar" ? "استكشف حسب المنطقة" : "EXPLORE BY REGION"}</p><h2>{region.region}</h2></div><span>{region.places.length} {locale === "ar" ? "وجهات" : region.places.length === 1 ? "place" : "places"}</span></div>
          <div className="destination-grid destination-grid--listing">{region.places.map((place) => <DestinationCard destination={place} locale={locale} key={place.id}/>)}</div>
        </section>)}
      </div> : <div className="empty-state"><p>{locale === "ar" ? "لا توجد وجهات منشورة حالياً." : "No destinations are published yet."}</p></div>}
      <section className="destination-marketplace-cta">
        <p className="eyebrow">{locale === "ar" ? "خطط لرحلتك" : "MAKE IT PERSONAL"}</p>
        <h2>{locale === "ar" ? "وجهتك هي البداية فقط." : "A destination is only the beginning."}</h2>
        <p>{locale === "ar" ? "قارن بين المرشدين والرحلات الخاصة، أو اطلب برنامجاً سياحياً مصمماً لك." : "Compare local guides and private tours, or ask providers to create a multi-day itinerary around your interests."}</p>
        <div className="hero-actions"><Link className="button button-dark" href="/guides">{locale === "ar" ? "اعثر على مرشد" : "Find a guide"}</Link><Link className="button button-outline" href="/custom-trip">{locale === "ar" ? "صمم رحلتك" : "Build a custom trip"}</Link></div>
      </section>
    </main>
  </>;
}

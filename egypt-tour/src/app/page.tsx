import Link from "next/link";
import { Prisma } from "@prisma/client";
import { connection } from "next/server";
import { DiscoverySearch } from "@/components/discovery-search";
import { DestinationCard, GuideCard, PlacePhoto, SectionHeading, TourCard } from "@/components/marketplace-cards";
import { Header } from "@/components/header";
import { prisma } from "@/lib/prisma";
import { getLocale } from "@/lib/locale";
import { t } from "@/lib/i18n";

export const instant = false;

export default async function Home() {
  await connection();
  const locale = await getLocale();
  let guides: Prisma.GuideProfileGetPayload<{ include: { agency: true } }>[] = [];
  let destinations: Awaited<ReturnType<typeof prisma.destination.findMany>> = [];
  let tours: Prisma.TourGetPayload<{ include: { agency: true } }>[] = [];
  let allGuideFilters: { cities: string[]; languages: string[] }[] = [];
  let allTourCities: { city: string }[] = [];
  let dbReady = true;
  try {
    [guides, destinations, tours, allGuideFilters, allTourCities] = await Promise.all([
      prisma.guideProfile.findMany({ where: { status: "APPROVED", agency: { status: "APPROVED" } }, include: { agency: true }, take: 4, orderBy: { name: "asc" } }),
      prisma.destination.findMany({ take: 20, orderBy: [{ city: "asc" }, { name: "asc" }] }),
      prisma.tour.findMany({ where: { isActive: true, agency: { status: "APPROVED" } }, include: { agency: true }, take: 12, orderBy: [{ city: "asc" }, { name: "asc" }] }),
      prisma.guideProfile.findMany({ where: { status: "APPROVED", agency: { status: "APPROVED" } }, select: { cities: true, languages: true } }),
      prisma.tour.findMany({ where: { isActive: true, agency: { status: "APPROVED" } }, distinct: ["city"], select: { city: true }, orderBy: { city: "asc" } }),
    ]);
  } catch { dbReady = false; }

  const cities = [...new Set([...allTourCities.map((item) => item.city), ...allGuideFilters.flatMap((guide) => guide.cities)])].sort((a, b) => a.localeCompare(b));
  const languages = [...new Set(allGuideFilters.flatMap((guide) => guide.languages))].sort((a, b) => a.localeCompare(b));

  // Choose recognizable catalogue entries from separate parts of Egypt when available.
  const featuredDestinationTerms = ["pyramids", "karnak", "philae", "abu simbel"];
  const featuredDestinations = featuredDestinationTerms
    .map((term) => destinations.find((place) => place.name.toLocaleLowerCase().includes(term)))
    .filter((place): place is (typeof destinations)[number] => Boolean(place));
  const destinationCards = featuredDestinations.length >= 3 ? featuredDestinations.slice(0, 4) : destinations.slice(0, 4);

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
          <div className="hero-image-caption"><span>{t(locale, "home.heroCaptionOne")}</span><span>{t(locale, "home.heroCaptionTwo")}</span></div>
        </div>
        <div className="hero-copy">
          <p className="eyebrow">{t(locale, "home.eyebrow")}</p>
          <h1>{t(locale, "home.title")}<br /><span>{t(locale, "home.titleAccent")}</span></h1>
          <p className="hero-sub">{t(locale, "home.intro")}</p>
          <div className="hero-actions">
            <Link className="button button-dark" href="/tours">{t(locale, "home.exploreJourneys")} <span aria-hidden="true">↗</span></Link>
            <Link className="button button-ghost-light" href="/guides">{t(locale, "home.findGuide")}</Link>
          </div>
        </div>
      </section>

      <section className="search-band" aria-label={locale === "ar" ? "البحث في إيجيبت تور" : "Search Egypt Tour"}>
        <div className="search-band__intro"><p className="eyebrow">{t(locale, "home.searchEyebrow")}</p><h2>{t(locale, "home.searchTitle")}</h2></div>
        {dbReady ? <DiscoverySearch cities={cities} languages={languages} locale={locale} /> : <p className="empty">{t(locale, "common.unavailable")}</p>}
      </section>

      {!dbReady && <p className="notice">{t(locale, "home.liveUnavailable")}</p>}

      <section className="section section-destinations">
        <SectionHeading eyebrow={t(locale, "home.destinationEyebrow")} title={t(locale, "home.destinationTitle")} href="/destinations" linkLabel={t(locale, "home.viewDestinations")} />
        {destinationCards.length ? <div className="destination-grid">{destinationCards.map((place) => <DestinationCard destination={place} key={place.id} locale={locale} />)}</div> : <div className="empty-state"><p>{t(locale, "common.noDestinations")}</p><Link className="text-link" href="/tours">{t(locale, "home.exploreAvailable")} ↗</Link></div>}
      </section>

      <section className="section section-tours">
        <SectionHeading eyebrow={t(locale, "home.agencyEyebrow")} title={t(locale, "home.journeysTitle")} href="/tours" linkLabel={t(locale, "home.viewJourneys")} />
        {tourCards.length ? <div className="tour-grid">{tourCards.map((tour) => <TourCard tour={tour} key={tour.id} locale={locale} />)}</div> : <div className="empty-state"><p>{t(locale, "common.noJourneys")}</p><Link className="text-link" href="/guides">{t(locale, "home.exploreLocalGuides")} ↗</Link></div>}
      </section>

      <section className="guides-section">
        <div className="section guides-section__inner">
          <SectionHeading eyebrow={t(locale, "home.peopleEyebrow")} title={t(locale, "home.guidesTitle")} href="/guides" linkLabel={t(locale, "home.viewGuides")} />
          {guides.length ? <div className="guide-grid">{guides.slice(0, 3).map((guide) => <GuideCard guide={guide} key={guide.id} locale={locale} />)}</div> : <div className="empty-state"><p>{t(locale, "common.noGuides")}</p><Link className="text-link" href="/destinations">{t(locale, "home.browseDestinations")} ↗</Link></div>}
        </div>
      </section>

      <section className="planning-section">
        <div className="planning-section__intro">
          <p className="eyebrow">{t(locale, "home.howEyebrow")}</p>
          <h2>{t(locale, "home.howTitle")}</h2>
          <p>{t(locale, "home.howIntro")}</p>
        </div>
        <div className="planning-steps">
          <article><span>01</span><h3>{t(locale, "home.stepOneTitle")}</h3><p>{t(locale, "home.stepOneText")}</p></article>
          <article><span>02</span><h3>{t(locale, "home.stepTwoTitle")}</h3><p>{t(locale, "home.stepTwoText")}</p></article>
          <article><span>03</span><h3>{t(locale, "home.stepThreeTitle")}</h3><p>{t(locale, "home.stepThreeText")}</p></article>
        </div>
        <p className="planning-note"><span aria-hidden="true">i</span>{t(locale, "home.requestNote")}</p>
      </section>

      <section className="partner-section">
        <div><p className="eyebrow">{t(locale, "home.partnerEyebrow")}</p><h2>{t(locale, "home.partnerTitle")}<br /><span>{t(locale, "home.partnerAccent")}</span></h2><p>{t(locale, "home.partnerIntro")}</p></div>
        <Link className="button button-light" href="/register/agency">{t(locale, "home.partnerCta")} <span aria-hidden="true">↗</span></Link>
      </section>
    </main>
  </>;
}

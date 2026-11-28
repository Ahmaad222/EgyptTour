import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Header } from "@/components/header";
import { GuideCard, PlacePhoto, SectionHeading, TourCard } from "@/components/marketplace-cards";
import { DestinationGallery, BrochureActions } from "@/components/destination-gallery";
import { ASWAN_NILE_EXPERIENCES } from "@/data/destinations";
import { getDestinationBrochure } from "@/data/destination-brochures";
import { getPlaceImage } from "@/lib/place-imagery";
import { prisma } from "@/lib/prisma";
import { getLocale } from "@/lib/locale";
import { displayCity, t } from "@/lib/i18n";

export const instant = false;

export default async function DestinationPage({ params }: { params: Promise<{ slug: string }> }) {
  await connection();
  const locale = await getLocale();
  const { slug } = await params;
  const place = await prisma.destination.findUnique({ where: { slug } });
  if (!place) notFound();

  const brochure = getDestinationBrochure(place.slug, place.description);
  const [guides, tours, relatedPlaces] = await Promise.all([
    prisma.guideProfile.findMany({ where: { status: "APPROVED", agency: { status: "APPROVED" }, cities: { has: place.city } }, include: { agency: true }, take: 4, orderBy: { name: "asc" } }),
    prisma.tour.findMany({ where: { isActive: true, agency: { status: "APPROVED" }, city: place.city }, include: { agency: true }, take: 4, orderBy: { name: "asc" } }),
    brochure.relatedSlugs.length ? prisma.destination.findMany({ where: { slug: { in: brochure.relatedSlugs } }, orderBy: { name: "asc" } }) : Promise.resolve([]),
  ]);
  const heroImage = getPlaceImage(place);

  return <>
    <Header />
    <main className="destination-detail brochure-page">
      <div className="breadcrumbs"><Link href="/">{t(locale, "details.home")}</Link><span aria-hidden="true">/</span><Link href="/destinations">{t(locale, "nav.destinations")}</Link><span aria-hidden="true">/</span><span>{place.name}</span></div>

      <section className="destination-hero brochure-hero">
        <PlacePhoto place={place} className="destination-hero__photo" priority sizes="100vw" />
        <div className="destination-hero__shade" />
        <div className="destination-hero__copy">
          <p className="eyebrow">{displayCity(locale, place.city)} · {locale === "ar" ? "دليل وجهة من إيجيبت تور" : "EGYPT TOUR DESTINATION BROCHURE"}</p>
          <h1>{place.name}</h1>
          <p>{brochure.tagline}</p>
          <div className="brochure-hero__meta"><span>{locale === "ar" ? "اكتشف المكان" : "Discover the place"}</span><span>{locale === "ar" ? "استكشف المرشدين المحليين" : "Explore local guides"}</span><span>{t(locale, "destination.navPlan")}</span></div>
        </div>
        {heroImage?.credit && <span className="brochure-image-credit">Image: {heroImage.credit}</span>}
      </section>

      <nav className="brochure-nav" aria-label={locale === "ar" ? "أقسام دليل الوجهة" : "Destination brochure sections"}>
        <a href="#overview">{t(locale, "destination.navOverview")}</a><a href="#gallery">{t(locale, "destination.navGallery")}</a><a href="#highlights">{t(locale, "destination.navHighlights")}</a><a href="#plan">{t(locale, "destination.navPlan")}</a><a href="#experiences">{t(locale, "destination.navNearby")}</a>
      </nav>

      <div className="brochure-layout">
        <div className="brochure-main-column">
          <section className="destination-overview brochure-overview" id="overview">
            <div><p className="eyebrow">{t(locale, "destination.storyEyebrow")}</p><h2>{locale === "ar" ? `اكتشف ${place.name} بعيداً عن الصور المعتادة.` : `Experience ${place.name} beyond the postcard.`}</h2></div>
            <div><p>{brochure.overview}</p><p className="form-hint">{t(locale, "destination.planningDisclaimer")}</p></div>
          </section>

          <section className="brochure-section" id="gallery">
            <SectionHeading eyebrow={t(locale, "destination.closerLook")} title={locale === "ar" ? `اكتشف ${place.name} بالصور.` : `Explore ${place.name} in pictures.`} />
            <DestinationGallery images={brochure.gallery} title={place.name} />
            <p className="brochure-image-disclaimer">{t(locale, "destination.imageDisclaimer")}</p>
          </section>

          <section className="brochure-section" id="highlights">
            <SectionHeading eyebrow={t(locale, "destination.whatNotMiss")} title={t(locale, "destination.highlightsTitle")} />
            <div className="brochure-highlight-grid">{brochure.highlights.map((item, index) => <article className="brochure-highlight" key={item}><span>{String(index + 1).padStart(2, "0")}</span><h3>{item}</h3></article>)}</div>
          </section>

          {place.slug === "aswan-the-nile" && <section className="brochure-section aswan-experiences" id="experiences">
            <SectionHeading eyebrow={t(locale, "destination.aswanEyebrow")} title={t(locale, "destination.nileTitle")} />
            <p className="brochure-section-intro">{t(locale, "destination.researchIntro")}</p>
            <div className="nile-experience-grid">
              {ASWAN_NILE_EXPERIENCES.map((experience, index) => <article className="nile-experience-card" key={experience.title}>
                <div className="nile-experience-card__top"><span>{String(index + 1).padStart(2, "0")}</span><span>{experience.category}</span></div>
                <h3>{experience.title}</h3>
                <p>{experience.summary}</p>
                <dl><div><dt>{t(locale, "destination.route")}</dt><dd>{experience.route}</dd></div><div><dt>{t(locale, "destination.typicalTiming")}</dt><dd>{experience.duration}</dd></div></dl>
                <p className="nile-experience-card__note">{experience.note}</p>
                {experience.officialUrl && <a className="nile-experience-card__link" href={experience.officialUrl} target="_blank" rel="noreferrer">{t(locale, "destination.officialSchedule")} ↗</a>}
              </article>)}
            </div>
            <p className="brochure-source-link">{t(locale, "destination.researchReference")}: <a href="https://www.experienceegypt.eg/en/City/9/aswan-abu-simbel" target="_blank" rel="noreferrer">Official Egypt Tourism Authority — Aswan & Abu Simbel ↗</a></p>
            <div className="brochure-cta-row"><p>{t(locale, "destination.confirmedDeparture")}</p><Link className="button button-dark" href="/tours?city=Aswan">{t(locale, "destination.aswanJourneys")} <span aria-hidden="true">↗</span></Link></div>
          </section>}

          <section className="brochure-section" id="plan">
            <SectionHeading eyebrow={t(locale, "destination.planComfortable")} title={t(locale, "destination.usefulThings")} />
            <div className="brochure-facts">
              <article><span className="brochure-fact-icon">◷</span><div><span>{t(locale, "destination.bestTime")}</span><strong>{brochure.bestTime}</strong></div></article>
              <article><span className="brochure-fact-icon">⌖</span><div><span>{t(locale, "destination.suggestedTime")}</span><strong>{brochure.suggestedStay}</strong></div></article>
            </div>
            <ul className="brochure-tips">{brochure.visitTips.map((tip) => <li key={tip}>{tip}</li>)}</ul>
          </section>

          {place.slug !== "aswan-the-nile" && <div id="experiences" className="brochure-anchor" aria-hidden="true" />}
          {relatedPlaces.length > 0 && <section className="brochure-section brochure-related-places">
            <SectionHeading eyebrow={t(locale, "destination.keepExploring")} title={t(locale, "destination.pairPlaces")} />
            <div className="destination-grid destination-grid--related">{relatedPlaces.map((related) => <Link className="destination-related-card" href={`/destinations/${related.slug}`} key={related.id}><PlacePhoto place={related} /><span><small>{displayCity(locale, related.city)}</small><strong>{related.name}</strong><em>{t(locale, "destination.exploreBrochure")} ↗</em></span></Link>)}</div>
          </section>}
        </div>

        <aside className="brochure-sidebar">
          <div className="brochure-download-card">
            <p className="eyebrow">{t(locale, "destination.yourGuide")}</p><h2>{place.name}</h2><p>{t(locale, "destination.saveCopy")}</p>
            <BrochureActions destinationName={place.name} />
          </div>
          <div className="brochure-sidebar-card"><p className="eyebrow">{t(locale, "destination.quickFacts")}</p><h3>{t(locale, "destination.atGlance")}</h3><dl><div><dt>{t(locale, "destination.region")}</dt><dd>{displayCity(locale, place.city)}</dd></div><div><dt>{t(locale, "destination.bestSeason")}</dt><dd>{brochure.bestTime}</dd></div><div><dt>{t(locale, "destination.suggestedVisit")}</dt><dd>{brochure.suggestedStay}</dd></div></dl></div>
          <div className="brochure-sidebar-card brochure-sidebar-card--quiet"><p className="eyebrow">{t(locale, "destination.travelContext")}</p><h3>{t(locale, "destination.meetGuide")}</h3><p>{t(locale, "destination.guidesIntro")}</p><Link className="text-link" href={`/guides?city=${encodeURIComponent(place.city)}`}>{t(locale, "destination.browseGuides")} ↗</Link></div>
        </aside>
      </div>

      {guides.length > 0 && <section className="section destination-related" id="guides"><SectionHeading eyebrow={t(locale, "destination.peopleKnow")} title={locale === "ar" ? `مرشدون محليون في ${displayCity(locale, place.city)}.` : `Local guides in ${place.city}.`} href={`/guides?city=${encodeURIComponent(place.city)}`} linkLabel={t(locale, "destination.viewGuides")} /><div className="guide-grid">{guides.map((guide) => <GuideCard guide={guide} key={guide.id} locale={locale} />)}</div></section>}
      {tours.length > 0 && <section className="section section-tours destination-related"><SectionHeading eyebrow={t(locale, "destination.journeysByAgencies")} title={locale === "ar" ? `اكتشف الرحلات في ${displayCity(locale, place.city)}.` : `Explore trips in ${place.city}.`} href={`/tours?city=${encodeURIComponent(place.city)}`} linkLabel={t(locale, "destination.viewJourneys")} /><div className="tour-grid">{tours.map((tour) => <TourCard tour={tour} key={tour.id} locale={locale} />)}</div></section>}
      {guides.length === 0 && tours.length === 0 && <section className="empty-state destination-empty"><p>{t(locale, "destination.noListings")}</p><Link className="button button-dark" href="/destinations">{t(locale, "destination.browseOther")}</Link></section>}
    </main>
  </>;
}

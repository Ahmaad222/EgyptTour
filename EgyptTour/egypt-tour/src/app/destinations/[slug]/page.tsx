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

export const instant = false;

export default async function DestinationPage({ params }: { params: Promise<{ slug: string }> }) {
  await connection();
  const [{ slug }, locale] = await Promise.all([params, getLocale()]);
  const place = await prisma.destination.findUnique({ where: { slug, isActive: true }, include: { translations: true } });
  if (!place) notFound();
  const translation = place.translations.find((item) => item.locale === locale);
  const destinationName = translation?.name ?? place.name;
  const destinationDescription = translation?.description ?? place.description;
  const brochure = getDestinationBrochure(place.slug, destinationDescription);
  const destinationTagline = translation?.tagline ?? brochure.tagline;
  const destinationOverview = locale === "ar" ? destinationDescription : brochure.overview;
  const highlights = translation?.highlights.length ? translation.highlights : brochure.highlights;
  const bestTime = translation?.bestTimeToVisit || brochure.bestTime;
  const suggestedStay = translation?.suggestedStay || brochure.suggestedStay;
  const visitTips = translation?.visitTips.length ? translation.visitTips : brochure.visitTips;
  const [guides, tours, relatedPlaces] = await Promise.all([
    prisma.guideProfile.findMany({ where: { status: "APPROVED", agency: { status: "APPROVED" }, cities: { has: place.city } }, include: { agency: true }, take: 4, orderBy: { name: "asc" } }),
    prisma.tour.findMany({ where: { isActive: true, isPrivate: true, agency: { status: "APPROVED" }, city: place.city }, include: { agency: true, translations: true }, take: 4, orderBy: { name: "asc" } }),
    brochure.relatedSlugs.length ? prisma.destination.findMany({ where: { slug: { in: brochure.relatedSlugs }, isActive: true }, include: { translations: true }, orderBy: { sortOrder: "asc" } }) : Promise.resolve([]),
  ]);
  const heroImage = getPlaceImage(place);

  return <>
    <Header />
    <main className="destination-detail brochure-page">
      <div className="breadcrumbs"><Link href="/">Home</Link><span aria-hidden="true">/</span><Link href="/destinations">Destinations</Link><span aria-hidden="true">/</span><span>{destinationName}</span></div>

      <section className="destination-hero brochure-hero">
        <PlacePhoto place={place} className="destination-hero__photo" priority sizes="100vw" />
        <div className="destination-hero__shade" />
        <div className="destination-hero__copy">
          <p className="eyebrow">{place.region} · EGYPT TOUR DESTINATION</p>
          <h1 dir={locale === "ar" ? "rtl" : undefined}>{destinationName}</h1>
          <p>{destinationTagline}</p>
          <div className="brochure-hero__meta"><span>Discover the place</span><span>Explore local guides</span><span>Plan your visit</span></div>
        </div>
        {heroImage?.credit && <span className="brochure-image-credit">Image: {heroImage.credit}</span>}
      </section>

      <nav className="brochure-nav" aria-label="Destination brochure sections">
        <a href="#overview">Overview</a><a href="#gallery">Gallery</a><a href="#highlights">Highlights</a><a href="#plan">Plan your visit</a><a href="#experiences">Journeys & nearby</a>
      </nav>

      <div className="brochure-layout">
        <div className="brochure-main-column">
          <section className="destination-overview brochure-overview" id="overview">
            <div><p className="eyebrow">THE STORY OF THIS PLACE</p><h2>{locale === "ar" ? `اكتشف ${destinationName} بتجربة محلية خاصة.` : `Experience ${destinationName} beyond the postcard.`}</h2></div>
            <div><p>{destinationOverview}</p><p className="form-hint">This brochure is a planning guide. Opening arrangements, ticket rules and transport schedules can change; confirm them with the official site or your local operator before travelling.</p></div>
          </section>

          <section className="brochure-section" id="gallery">
            <SectionHeading eyebrow="A CLOSER LOOK" title={locale === "ar" ? `صور من ${destinationName}` : `Explore ${destinationName} in pictures.`} />
            <DestinationGallery images={brochure.gallery} title={place.name} />
            <p className="brochure-image-disclaimer">Some destination visuals are AI-generated editorial illustrations, not documentary photographs. Image credits and asset notes are listed in the project’s image attribution document.</p>
          </section>

          <section className="brochure-section" id="highlights">
            <SectionHeading eyebrow="WHAT NOT TO MISS" title="Highlights worth making time for." />
            <div className="brochure-highlight-grid">{highlights.map((item, index) => <article className="brochure-highlight" key={item}><span>{String(index + 1).padStart(2, "0")}</span><h3>{item}</h3></article>)}</div>
          </section>

          {place.slug === "aswan-the-nile" && <section className="brochure-section aswan-experiences" id="experiences">
            <SectionHeading eyebrow="ASWAN ON THE WATER" title="Nile experiences to add to your stay." />
            <p className="brochure-section-intro">These are destination ideas researched from Egypt’s official tourism guidance and local experience descriptions. They are not live bookable offers; ask an approved agency for current availability, inclusions and a final quote.</p>
            <div className="nile-experience-grid">
              {ASWAN_NILE_EXPERIENCES.map((experience, index) => <article className="nile-experience-card" key={experience.title}>
                <div className="nile-experience-card__top"><span>{String(index + 1).padStart(2, "0")}</span><span>{experience.category}</span></div>
                <h3>{experience.title}</h3>
                <p>{experience.summary}</p>
                <dl><div><dt>Route</dt><dd>{experience.route}</dd></div><div><dt>Typical timing</dt><dd>{experience.duration}</dd></div></dl>
                <p className="nile-experience-card__note">{experience.note}</p>
                {experience.officialUrl && <a className="nile-experience-card__link" href={experience.officialUrl} target="_blank" rel="noreferrer">Check official show schedule ↗</a>}
              </article>)}
            </div>
            <p className="brochure-source-link">Research reference: <a href="https://www.experienceegypt.eg/en/City/9/aswan-abu-simbel" target="_blank" rel="noreferrer">Official Egypt Tourism Authority — Aswan & Abu Simbel ↗</a></p>
            <div className="brochure-cta-row"><p>Looking for a confirmed departure?</p><Link className="button button-dark" href="/tours?city=Aswan">View agency-listed Aswan journeys <span aria-hidden="true">↗</span></Link></div>
          </section>}

          <section className="brochure-section" id="plan">
            <SectionHeading eyebrow="PLAN A COMFORTABLE VISIT" title="A few useful things to know." />
            <div className="brochure-facts">
              <article><span className="brochure-fact-icon">◷</span><div><span>Best time to visit</span><strong>{bestTime}</strong></div></article>
              <article><span className="brochure-fact-icon">⌖</span><div><span>Suggested time</span><strong>{suggestedStay}</strong></div></article>
            </div>
            <ul className="brochure-tips">{visitTips.map((tip) => <li key={tip}>{tip}</li>)}</ul>
          </section>

          {place.slug !== "aswan-the-nile" && <div id="experiences" className="brochure-anchor" aria-hidden="true" />}
          {relatedPlaces.length > 0 && <section className="brochure-section brochure-related-places">
            <SectionHeading eyebrow="KEEP EXPLORING" title="Places to pair with this visit." />
            <div className="destination-grid destination-grid--related">{relatedPlaces.map((related) => <Link className="destination-related-card" href={`/destinations/${related.slug}`} key={related.id}><PlacePhoto place={related} /><span><small>{related.city}</small><strong>{related.name}</strong><em>Explore brochure ↗</em></span></Link>)}</div>
          </section>}
        </div>

        <aside className="brochure-sidebar">
          <div className="brochure-download-card">
            <p className="eyebrow">YOUR DESTINATION GUIDE</p><h2>{destinationName}</h2><p>{locale === "ar" ? "احفظ دليلاً مختصراً للوجهة يشمل النظرة العامة وأهم المعالم ونصائح الزيارة." : "Save a destination guide with the overview, highlights, travel notes and image gallery."}</p>
            <BrochureActions destinationName={destinationName} />
          </div>
          <div className="brochure-sidebar-card"><p className="eyebrow">QUICK FACTS</p><h3>At a glance</h3><dl><div><dt>Region</dt><dd>{place.city}</dd></div><div><dt>Best season</dt><dd>{bestTime}</dd></div><div><dt>Suggested visit</dt><dd>{suggestedStay}</dd></div></dl></div>
          <div className="brochure-sidebar-card brochure-sidebar-card--quiet"><p className="eyebrow">TRAVEL WITH CONTEXT</p><h3>Meet a local guide.</h3><p>Explore approved guides who list {place.city} among the places they work.</p><Link className="text-link" href={`/guides?city=${encodeURIComponent(place.city)}`}>Browse local guides ↗</Link></div>
        </aside>
      </div>

      {guides.length > 0 && <section className="section destination-related" id="guides"><SectionHeading eyebrow="PEOPLE WHO KNOW THIS PLACE" title={`Local guides in ${place.city}.`} href={`/guides?city=${encodeURIComponent(place.city)}`} linkLabel="View all guides" /><div className="guide-grid">{guides.map((guide) => <GuideCard guide={guide} key={guide.id} />)}</div></section>}
      {tours.length > 0 && <section className="section section-tours destination-related"><SectionHeading eyebrow="JOURNEYS LISTED BY APPROVED AGENCIES" title={`Explore trips in ${place.city}.`} href={`/tours?city=${encodeURIComponent(place.city)}`} linkLabel="View all journeys" /><div className="tour-grid">{tours.map((tour) => <TourCard tour={tour} locale={locale} key={tour.id} />)}</div></section>}
      {guides.length === 0 && tours.length === 0 && <section className="empty-state destination-empty"><p>No approved guides or agency-listed journeys are currently available for this destination. The brochure above is still available as a planning guide.</p><Link className="button button-dark" href="/destinations">Browse other destinations</Link></section>}
    </main>
  </>;
}

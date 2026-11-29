import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Header } from "@/components/header";
import { InitialsAvatar, PlacePhoto, SectionHeading, TourCard } from "@/components/marketplace-cards";
import { prisma } from "@/lib/prisma";
import { getLocale } from "@/lib/locale";

export const instant = false;

export default async function TourPage({ params }: { params: Promise<{ id: string }> }) {
  await connection();
  const [{ id }, locale] = await Promise.all([params, getLocale()]);
  const tour = await prisma.tour.findFirst({ where: { id, isActive: true, isPrivate: true, agency: { status: "APPROVED" } }, include: { agency: true, translations: true, itinerary: { orderBy: [{ dayNumber: "asc" }, { position: "asc" }] } } });
  if (!tour) notFound();
  const [guides, related] = await Promise.all([
    prisma.guideProfile.findMany({ where: { agencyId: tour.agencyId, status: "APPROVED" }, include: { agency: true }, orderBy: { name: "asc" } }),
    prisma.tour.findMany({ where: { id: { not: tour.id }, isActive: true, isPrivate: true, agency: { status: "APPROVED" }, city: tour.city }, include: { agency: true, translations: true }, take: 2, orderBy: { name: "asc" } }),
  ]);
  const translation = tour.translations.find((item) => item.locale === locale);
  const tourName = translation?.name ?? tour.name;
  const tourDescription = translation?.description ?? tour.description;
  const tourPrice = Number(tour.price).toFixed(2);

  return <>
    <Header />
    <main className="tour-detail-page">
      <div className="breadcrumbs page-shell--wide"><Link href="/">Home</Link><span aria-hidden="true">/</span><Link href="/tours">Journeys</Link><span aria-hidden="true">/</span><span>{tourName}</span></div>
      <section className="tour-detail-hero">
        <PlacePhoto place={{ city: tour.city, name: tour.name }} className="tour-detail-hero__photo" priority sizes="100vw" />
        <div className="tour-detail-hero__shade" />
        <div className="tour-detail-hero__copy"><p className="eyebrow">{tour.city} · PRIVATE {tour.kind === "CRUISE" ? "NILE EXPERIENCE" : "TOUR"}</p><h1>{tourName}</h1><p>{tourDescription}</p><span className="tour-agency">Offered by {tour.agency.name}</span></div>
      </section>
      <div className="tour-detail-layout page-shell page-shell--wide">
        <div className="tour-detail-main">
          <section className="tour-overview"><p className="eyebrow">{tour.category.toLocaleUpperCase()}</p><h2>Made private for your party.</h2><p>{tourDescription}</p><p className="form-hint">This listing is a private experience. It is not a shared-seat or join-in tour.</p></section>
          <section className="tour-facts"><div><span>Destination</span><strong>{tour.city}</strong></div><div><span>Duration</span><strong>{tour.duration}{tour.kind === "CRUISE" ? ` · ${tour.durationDays} days` : ""}</strong></div><div><span>Journey type</span><strong>{tour.kind === "CRUISE" ? "Private Nile experience" : "Private tour"}</strong></div><div><span>Maximum party</span><strong>{tour.maxPartySize} travellers</strong></div><div><span>Price model</span><strong>{tour.pricingModel === "PER_PERSON" ? "Per person" : "Per private group"}</strong></div><div><span>Meeting point</span><strong>{tour.meetingPoint || tour.city}</strong></div><div><span>Provider</span><strong>{tour.agency.name}</strong></div></section>
          {tour.itinerary.length > 0 && <section className="tour-itinerary"><SectionHeading eyebrow="YOUR PRIVATE ITINERARY" title="How the experience unfolds."/><div className="tour-itinerary-list">{tour.itinerary.map((stop) => <article className="tour-itinerary-stop" key={stop.id}><span>DAY {stop.dayNumber}{stop.startTime ? ` · ${stop.startTime}` : ""}</span><div><h3>{stop.title}</h3><p>{stop.description}</p></div></article>)}</div></section>}
          {(tour.included.length > 0 || tour.excluded.length > 0) && <section className="tour-inclusions"><div><p className="eyebrow">WHAT&apos;S INCLUDED</p><ul>{tour.included.map((item) => <li key={item}>{item}</li>)}</ul></div><div><p className="eyebrow">NOT INCLUDED</p><ul>{tour.excluded.map((item) => <li key={item}>{item}</li>)}</ul></div></section>}
          {tour.cancellationPolicy && <section className="tour-cancellation"><p className="eyebrow">CANCELLATION POLICY</p><p>{tour.cancellationPolicy}</p></section>}
          <section className="guide-choice"><SectionHeading eyebrow="MAKE IT PERSONAL" title="Choose a local guide." />
            {guides.length ? <div className="guide-choice-list">{guides.map((guide) => <article className="guide-choice-card" key={guide.id}><InitialsAvatar name={guide.name} /><div><p className="eyebrow">{guide.cities.join(" · ")}</p><h3>{guide.name}</h3><p>{guide.yearsExperience} years · {guide.languages.join(" · ")}</p><strong>${Number(guide.pricePerDay).toFixed(2)} USD / day</strong></div><Link className="button button-dark" href={`/guides/${guide.id}?tourId=${encodeURIComponent(tour.id)}#request-booking`}>Request with {guide.name.split(" ")[0]} <span aria-hidden="true">↗</span></Link></article>)}</div>
              : <div className="empty-state"><p>No approved guides from this agency are available for this journey yet.</p><Link className="text-link" href="/guides">Browse all local guides ↗</Link></div>}
          </section>
        </div>
        <aside className="tour-price-panel"><p className="eyebrow">PRIVATE EXPERIENCE PRICE</p><p className="tour-price-panel__price">${tourPrice}<span> USD</span></p><p>{tour.pricingModel === "PER_PERSON" ? "Price per traveller. The final total depends on your party size." : "One price for your private party, up to the listed maximum group size."}</p><div className="tour-price-panel__rule" /><p>Final inclusions, assigned guide and availability are confirmed by the provider before the booking is confirmed.</p><Link className="button button-dark" href={guides[0] ? `/guides/${guides[0].id}?tourId=${encodeURIComponent(tour.id)}#request-booking` : "/guides"}>Choose a guide <span aria-hidden="true">↗</span></Link></aside>
      </div>
      {related.length > 0 && <section className="section section-tours"><SectionHeading eyebrow={`MORE FROM ${tour.city.toLocaleUpperCase()}`} title="Keep exploring nearby." href={`/tours?city=${encodeURIComponent(tour.city)}`} linkLabel="All journeys in this destination" /><div className="tour-grid">{related.map((item) => <TourCard tour={item} locale={locale} key={item.id} />)}</div></section>}
    </main>
  </>;
}

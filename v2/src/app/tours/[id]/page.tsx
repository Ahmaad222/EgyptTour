import Image from "next/image";
import { publicTourFilter } from "@/lib/public-catalog";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Header } from "@/components/header";
import { QuickBookingPanel } from "@/components/quick-booking-panel";
import { InitialsAvatar, PlacePhoto, SectionHeading, TourCard } from "@/components/marketplace-cards";
import { prisma } from "@/lib/prisma";

export const instant = false;

export default async function TourPage({ params }: { params: Promise<{ id: string }> }) {
  await connection();
  const { id } = await params;
  const tour = await prisma.tour.findFirst({ where: { id, ...publicTourFilter() }, include: { agency: true, tourItineraryStops: { orderBy: [{ dayNumber: "asc" }, { position: "asc" }] } } });
  if (!tour?.agency || !tour.city || !tour.agencyId) notFound();
  const [guides, related] = await Promise.all([
    prisma.guideProfile.findMany({ where: { agencyId: tour.agencyId, status: "APPROVED" }, include: { agency: true }, orderBy: { name: "asc" } }),
    prisma.tour.findMany({ where: { id: { not: tour.id }, ...publicTourFilter(), city: tour.city }, include: { agency: true }, take: 2, orderBy: { name: "asc" } }),
  ]);
  const tourPrice = Number(tour.price).toFixed(2);
  const itineraryDays = [...new Set(tour.tourItineraryStops.map((stop) => stop.dayNumber))].map((day) => ({
    day, stops: tour.tourItineraryStops.filter((stop) => stop.dayNumber === day),
  }));

  return <>
    <Header />
    <main className="tour-detail-page">
      <div className="breadcrumbs page-shell--wide"><Link href="/">Home</Link><span aria-hidden="true">/</span><Link href="/tours">Journeys</Link><span aria-hidden="true">/</span><span>{tour.name}</span></div>
      <section className="tour-detail-hero">
        {tour.imagePath ? <div className="place-photo tour-detail-hero__photo"><Image src={tour.imagePath} alt={tour.name} fill priority sizes="100vw"/></div> : <PlacePhoto place={{ city: tour.city, name: tour.name }} className="tour-detail-hero__photo" priority sizes="100vw" />}
        <div className="tour-detail-hero__shade" />
        <div className="tour-detail-hero__copy"><p className="eyebrow">{tour.city} · {tour.kind === "CRUISE" ? "NILE CRUISE" : "LOCAL JOURNEY"}</p><h1>{tour.name}</h1><p>{tour.description}</p><span className="tour-agency">Offered by {tour.agency.name}</span></div>
      </section>
      <div className="tour-detail-layout page-shell page-shell--wide">
        <div className="tour-detail-main">
          <section className="tour-overview"><p className="eyebrow">ABOUT THIS JOURNEY</p><h2>Make the day your own.</h2><p>{tour.description}</p></section>
          <section className="tour-facts"><div><span>Destination</span><strong>{tour.city}</strong></div><div><span>Duration</span><strong>{tour.duration}{tour.kind === "CRUISE" ? ` · ${tour.durationDays} days` : ""}</strong></div><div><span>Journey type</span><strong>{tour.kind === "CRUISE" ? "Nile cruise" : tour.isPrivate ? "Private tour" : "Shared tour"}</strong></div><div><span>Agency</span><strong>{tour.agency.name}</strong></div></section>
          <section className="tour-itinerary-section"><p className="eyebrow">DAY BY DAY</p><h2>Your journey, step by step.</h2>
            {itineraryDays.length ? <div className="tour-itinerary-list">{itineraryDays.map(({day,stops})=><article className="tour-itinerary-day" key={day}><h3>Day {day}</h3><ol>{stops.map((stop)=><li key={stop.id}><div>{stop.startTime && <strong>{stop.startTime}</strong>}<b>{stop.title}</b><p>{stop.description}</p></div></li>)}</ol></article>)}</div> : <p className="form-hint">The agency is preparing the detailed itinerary for this journey. Confirm the final day plan with the agency before travel.</p>}
          </section>
          {(tour.included.length > 0 || tour.excluded.length > 0 || tour.meetingPoint || tour.pickupInfo || tour.cancellationPolicy) && <section className="tour-inclusions-section"><p className="eyebrow">PRACTICAL DETAILS</p><h2>Know what is included.</h2>
            <div className="tour-practical-grid">
              {tour.meetingPoint && <div><h3>Meeting point</h3><p>{tour.meetingPoint}</p></div>}
              {tour.pickupInfo && <div><h3>Pickup arrangements</h3><p>{tour.pickupInfo}</p></div>}
              {tour.included.length > 0 && <div><h3>Included</h3><ul>{tour.included.map((item)=><li key={item}>{item}</li>)}</ul></div>}
              {tour.excluded.length > 0 && <div><h3>Not included</h3><ul>{tour.excluded.map((item)=><li key={item}>{item}</li>)}</ul></div>}
              {tour.cancellationPolicy && <div><h3>Cancellation policy</h3><p>{tour.cancellationPolicy}</p></div>}
            </div>
          </section>}
          <section className="guide-choice"><SectionHeading eyebrow="MAKE IT PERSONAL" title="Choose a local guide." />
            <p className="form-hint">At the booking step, you can optionally add airport pickup, hotel-to-airport drop-off or hotel/sightseeing transfers. Choose your pickup and drop-off locations, or ask EgyptTour to arrange them with the agency.</p>
            {guides.length && tour.currency === "USD" ? <div className="guide-choice-list">{guides.map((guide) => <article className="guide-choice-card" key={guide.id}><InitialsAvatar name={guide.name} /><div><p className="eyebrow">{guide.cities.join(" · ")}</p><h3>{guide.name}</h3><p>{guide.yearsExperience} years · {guide.languages.join(" · ")}</p><strong>${Number(guide.pricePerDay).toFixed(2)} USD / day</strong></div><Link className="button button-dark" href={`/guides/${guide.id}?tourId=${encodeURIComponent(tour.id)}#request-booking`}>Request with {guide.name.split(" ")[0]} <span aria-hidden="true">↗</span></Link></article>)}</div>
              : <div className="empty-state"><p>No approved guides from this agency are available for this journey yet.</p><Link className="text-link" href="/guides">Browse all local guides ↗</Link></div>}
          </section>
        </div>
        <aside className="tour-price-panel"><QuickBookingPanel tourId={tour.id} tourName={tour.name} price={tourPrice} currency={tour.currency ?? "USD"} pricingModel={tour.pricingModel ?? "PER_GROUP"} durationDays={tour.durationDays ?? 1} cancellationPolicy={tour.cancellationPolicy} included={tour.included} pickupInfo={tour.pickupInfo} guides={guides.map((guide) => ({ id: guide.id, name: guide.name, languages: guide.languages, pricePerDay: Number(guide.pricePerDay).toFixed(2), yearsExperience: guide.yearsExperience }))} /></aside>
      </div>
      {related.length > 0 && <section className="section section-tours"><SectionHeading eyebrow={`MORE FROM ${tour.city.toLocaleUpperCase()}`} title="Keep exploring nearby." href={`/tours?city=${encodeURIComponent(tour.city)}`} linkLabel="All journeys in this destination" /><div className="tour-grid">{related.map((item) => <TourCard tour={item} key={item.id} />)}</div></section>}
    </main>
  </>;
}

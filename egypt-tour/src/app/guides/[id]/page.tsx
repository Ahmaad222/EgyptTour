import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { BookingForm } from "@/components/booking-form";
import { FavoriteButton } from "@/components/favorite-button";
import { Header } from "@/components/header";
import { InitialsAvatar, PlacePhoto, SectionHeading, TourCard } from "@/components/marketplace-cards";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export const instant = false;

const weekdays = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

export default async function GuidePage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ tourId?: string }> }) {
  await connection();
  const [{ id }, { tourId }] = await Promise.all([params, searchParams]);
  const [guide, session] = await Promise.all([
    prisma.guideProfile.findFirst({ where: { id, status: "APPROVED", agency: { status: "APPROVED" } }, include: { agency: true, workingDays: { orderBy: { weekday: "asc" } } } }),
    getSession(),
  ]);
  if (!guide) notFound();
  const tours = await prisma.tour.findMany({ where: { agencyId: guide.agencyId, isActive: true }, include: { agency: true }, orderBy: { name: "asc" } });
  const selectedTour = tours.find((tour) => tour.id === tourId);
  const transportOptions = await prisma.transportOffering.findMany({
    where: {
      guideId: guide.id,
      mode: "GUIDE_AS_DRIVER",
      serviceType: "GUIDED_DAY",
      isActive: true,
      status: "APPROVED",
      agency: { status: "APPROVED" },
      vehicle: { status: "APPROVED" },
    },
    include: { vehicle: { select: { make: true, model: true, passengerCapacity: true } } },
    orderBy: { price: "asc" },
  });

  return <>
    <Header />
    <main className="profile-page page-shell page-shell--wide">
      <div className="breadcrumbs"><Link href="/">Home</Link><span aria-hidden="true">/</span><Link href="/guides">Guides</Link><span aria-hidden="true">/</span><span>{guide.name}</span></div>
      <section className="guide-profile-hero">
        <PlacePhoto place={{ city: guide.cities[0] }} className="guide-profile-hero__photo" priority sizes="100vw" />
        <div className="guide-profile-hero__shade" />
        <div className="guide-profile-identity"><InitialsAvatar name={guide.name} className="guide-profile-avatar" /><p className="eyebrow">LOCAL GUIDE · {guide.agency.name}</p><h1>{guide.name}</h1><p>{guide.cities.join(" · ")}</p></div>
      </section>
      <div className="guide-profile-layout">
        <div className="guide-profile-main">
          <section className="profile-section"><p className="eyebrow">ABOUT</p><h2>Get to know {guide.name.split(" ")[0]}.</h2><p className="profile-bio">{guide.bio}</p></section>
          <section className="profile-facts">
            <div><span>Experience</span><strong>{guide.yearsExperience} {guide.yearsExperience === 1 ? "year" : "years"}</strong></div>
            <div><span>Languages</span><strong>{guide.languages.join(" · ") || "Not listed"}</strong></div>
            <div><span>Works in</span><strong>{guide.cities.join(" · ")}</strong></div>
            {guide.workingDays.length > 0 && <div><span>Working days</span><strong>{guide.workingDays.map(({ weekday }) => weekdays[weekday]).filter(Boolean).join(" · ")}</strong></div>}
          </section>
          <section className="profile-section profile-rate"><p className="eyebrow">GUIDE FEE</p><h2>${Number(guide.pricePerDay).toFixed(2)} <span>USD per day</span></h2><p className="form-hint">The guide fee is calculated for each day from the requested start date through the end date.</p></section>
          <section className="profile-section"><FavoriteButton guideId={guide.id} canLoadStatus={Boolean(session?.emailVerifiedAt)} /></section>
          {tours.length > 0 && <section className="section profile-tours"><SectionHeading eyebrow={`FROM ${guide.agency.name.toLocaleUpperCase()}`} title="Journeys this guide can lead." /><div className="tour-grid">{tours.slice(0, 3).map((tour) => <TourCard tour={tour} key={tour.id} />)}</div></section>}
        </div>
        <aside className="booking-panel" id="request-booking">
          <p className="eyebrow">PLAN A JOURNEY</p><h2>Request a booking</h2>
          <p className="booking-panel__intro">Choose your dates and share a few details. The agency will review your request.</p>
          {selectedTour && <div className="selected-tour"><span>SELECTED JOURNEY</span><strong>{selectedTour.name}</strong><span>${Number(selectedTour.price).toFixed(2)} USD · fixed tour fee</span></div>}
          <BookingForm guideId={guide.id} guideDailyRate={Number(guide.pricePerDay).toFixed(2)} defaultTourId={selectedTour?.id} tours={tours.map((tour) => ({ id: tour.id, name: tour.name, price: Number(tour.price).toFixed(2) }))} transportOptions={transportOptions.map((option) => ({ id: option.id, title: option.title, price: Number(option.price).toFixed(2), vehicle: option.vehicle }))} />
          <p className="form-hint">No payment is taken here. A pending request does not reserve dates. The agency sets the final price when responding.</p>
        </aside>
      </div>
    </main>
  </>;
}

import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { BookingForm } from "@/components/booking-form";
import { FavoriteButton } from "@/components/favorite-button";
import { Header } from "@/components/header";
import { InitialsAvatar, PlacePhoto, SectionHeading, TourCard } from "@/components/marketplace-cards";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getLocale } from "@/lib/locale";
import { displayCity, t } from "@/lib/i18n";

export const instant = false;

const weekdays = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const arabicWeekdays = ["الأحد", "الاثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت"];

export default async function GuidePage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ tourId?: string }> }) {
  await connection();
  const locale = await getLocale();
  const [{ id }, { tourId }] = await Promise.all([params, searchParams]);
  const [guide, session] = await Promise.all([
    prisma.guideProfile.findFirst({ where: { id, status: "APPROVED", agency: { status: "APPROVED" } }, include: { agency: true, workingDays: { orderBy: { weekday: "asc" } } } }),
    getSession(),
  ]);
  if (!guide) notFound();
  const tours = await prisma.tour.findMany({ where: { agencyId: guide.agencyId, isActive: true }, include: { agency: true }, orderBy: { name: "asc" } });
  const selectedTour = tours.find((tour) => tour.id === tourId);

  return <>
    <Header />
    <main className="profile-page page-shell page-shell--wide">
      <div className="breadcrumbs"><Link href="/">{t(locale, "details.home")}</Link><span aria-hidden="true">/</span><Link href="/guides">{t(locale, "details.guides")}</Link><span aria-hidden="true">/</span><span>{guide.name}</span></div>
      <section className="guide-profile-hero">
        <PlacePhoto place={{ city: guide.cities[0] }} className="guide-profile-hero__photo" priority sizes="100vw" />
        <div className="guide-profile-hero__shade" />
        <div className="guide-profile-identity"><InitialsAvatar name={guide.name} className="guide-profile-avatar" /><p className="eyebrow">{t(locale, "common.localGuide")} · {guide.agency.name}</p><h1>{guide.name}</h1><p>{guide.cities.map((city) => displayCity(locale, city)).join(" · ")}</p></div>
      </section>
      <div className="guide-profile-layout">
        <div className="guide-profile-main">
          <section className="profile-section"><p className="eyebrow">{t(locale, "profile.about")}</p><h2>{locale === "ar" ? `تعرّف إلى ${guide.name.split(" ")[0]}.` : `Get to know ${guide.name.split(" ")[0]}.`}</h2><p className="profile-bio">{guide.bio}</p></section>
          <section className="profile-facts">
            <div><span>{t(locale, "profile.experience")}</span><strong>{guide.yearsExperience} {locale === "ar" ? t(locale, "details.years") : guide.yearsExperience === 1 ? "year" : "years"}</strong></div>
            <div><span>{t(locale, "profile.languages")}</span><strong>{guide.languages.join(" · ") || t(locale, "profile.notListed")}</strong></div>
            <div><span>{t(locale, "profile.worksIn")}</span><strong>{guide.cities.map((city) => displayCity(locale, city)).join(" · ")}</strong></div>
            {guide.workingDays.length > 0 && <div><span>{t(locale, "profile.workingDays")}</span><strong>{guide.workingDays.map(({ weekday }) => (locale === "ar" ? arabicWeekdays : weekdays)[weekday]).filter(Boolean).join(" · ")}</strong></div>}
          </section>
          <section className="profile-section profile-rate"><p className="eyebrow">{t(locale, "profile.guideFee")}</p><h2>${Number(guide.pricePerDay).toFixed(2)} <span>{t(locale, "profile.perDay")}</span></h2><p className="form-hint">{t(locale, "profile.feeExplanation")}</p></section>
          <section className="profile-section"><FavoriteButton guideId={guide.id} canLoadStatus={Boolean(session?.emailVerifiedAt)} /></section>
          {tours.length > 0 && <section className="section profile-tours"><SectionHeading eyebrow={locale === "ar" ? `من ${guide.agency.name}` : `FROM ${guide.agency.name.toLocaleUpperCase()}`} title={locale === "ar" ? "رحلات يمكن لهذا المرشد قيادتها." : "Journeys this guide can lead."} /><div className="tour-grid">{tours.slice(0, 3).map((tour) => <TourCard tour={tour} key={tour.id} locale={locale} />)}</div></section>}
        </div>
        <aside className="booking-panel" id="request-booking">
          <p className="eyebrow">{t(locale, "profile.planJourney")}</p><h2>{t(locale, "profile.requestBooking")}</h2>
          <p className="booking-panel__intro">{t(locale, "profile.bookingIntro")}</p>
          {selectedTour && <div className="selected-tour"><span>{t(locale, "profile.selectedJourney")}</span><strong>{selectedTour.name}</strong><span>${Number(selectedTour.price).toFixed(2)} USD · fixed tour fee</span></div>}
          <BookingForm guideId={guide.id} guideDailyRate={Number(guide.pricePerDay).toFixed(2)} defaultTourId={selectedTour?.id} tours={tours.map((tour) => ({ id: tour.id, name: tour.name, price: Number(tour.price).toFixed(2) }))} locale={locale} />
          <p className="form-hint">{t(locale, "profile.noPayment")}</p>
        </aside>
      </div>
    </main>
  </>;
}

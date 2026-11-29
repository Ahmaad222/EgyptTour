import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Header } from "@/components/header";
import { InitialsAvatar, PlacePhoto, SectionHeading, TourCard } from "@/components/marketplace-cards";
import { prisma } from "@/lib/prisma";
import { getLocale } from "@/lib/locale";
import { displayCity, t } from "@/lib/i18n";

export const instant = false;

export default async function TourPage({ params }: { params: Promise<{ id: string }> }) {
  await connection();
  const locale = await getLocale();
  const { id } = await params;
  const tour = await prisma.tour.findFirst({ where: { id, isActive: true, agency: { status: "APPROVED" } }, include: { agency: true } });
  if (!tour) notFound();
  const [guides, related] = await Promise.all([
    prisma.guideProfile.findMany({ where: { agencyId: tour.agencyId, status: "APPROVED" }, include: { agency: true }, orderBy: { name: "asc" } }),
    prisma.tour.findMany({ where: { id: { not: tour.id }, isActive: true, agency: { status: "APPROVED" }, city: tour.city }, include: { agency: true }, take: 2, orderBy: { name: "asc" } }),
  ]);
  const tourPrice = Number(tour.price).toFixed(2);

  return <>
    <Header />
    <main className="tour-detail-page">
      <div className="breadcrumbs page-shell--wide"><Link href="/">{t(locale, "details.home")}</Link><span aria-hidden="true">/</span><Link href="/tours">{t(locale, "details.journeys")}</Link><span aria-hidden="true">/</span><span>{tour.name}</span></div>
      <section className="tour-detail-hero">
        <PlacePhoto place={{ city: tour.city, name: tour.name }} imageKind="tour" className="tour-detail-hero__photo" priority sizes="100vw" />
        <div className="tour-detail-hero__shade" />
        <div className="tour-detail-hero__copy"><p className="eyebrow">{displayCity(locale, tour.city)} · {tour.kind === "CRUISE" ? t(locale, "common.nileCruise") : t(locale, "common.localExperience")}</p><h1>{tour.name}</h1><p>{tour.description}</p><span className="tour-agency">{locale === "ar" ? "مقدمة من" : "Offered by"} {tour.agency.name}</span></div>
      </section>
      <div className="tour-detail-layout page-shell page-shell--wide">
        <div className="tour-detail-main">
          <section className="tour-overview"><p className="eyebrow">{t(locale, "details.aboutJourney")}</p><h2>{t(locale, "details.journeyHeadline")}</h2><p>{tour.description}</p></section>
          <section className="tour-facts"><div><span>{t(locale, "details.destination")}</span><strong>{displayCity(locale, tour.city)}</strong></div><div><span>{t(locale, "details.duration")}</span><strong>{tour.duration}{tour.kind === "CRUISE" ? ` · ${tour.durationDays} days` : ""}</strong></div><div><span>{t(locale, "details.journeyType")}</span><strong>{tour.kind === "CRUISE" ? t(locale, "common.nileCruise") : (locale === "ar" ? "رحلة خاصة" : "Private tour")}</strong></div><div><span>{t(locale, "details.agency")}</span><strong>{tour.agency.name}</strong></div></section>
          <section className="guide-choice"><SectionHeading eyebrow={t(locale, "details.makePersonal")} title={t(locale, "details.chooseGuide")} />
            {guides.length ? <div className="guide-choice-list">{guides.map((guide) => <article className="guide-choice-card" key={guide.id}><InitialsAvatar name={guide.name} /><div><p className="eyebrow">{guide.cities.map((city) => displayCity(locale, city)).join(" · ")}</p><h3>{guide.name}</h3><p>{guide.yearsExperience} {t(locale, "details.years")} · {guide.languages.join(" · ")}</p><strong>${Number(guide.pricePerDay).toFixed(2)} {t(locale, "profile.perDay")}</strong></div><Link className="button button-dark" href={`/guides/${guide.id}?tourId=${encodeURIComponent(tour.id)}#request-booking`}>{t(locale, "details.requestWith")} {guide.name.split(" ")[0]} <span aria-hidden="true">↗</span></Link></article>)}</div>
              : <div className="empty-state"><p>{t(locale, "common.noGuides")}</p><Link className="text-link" href="/guides">{t(locale, "details.browseGuides")} ↗</Link></div>}
          </section>
        </div>
        <aside className="tour-price-panel"><p className="eyebrow">{t(locale, "details.fixedFee")}</p><p className="tour-price-panel__price">${tourPrice}<span> USD</span></p><p>{t(locale, "details.oncePerBooking")}</p><div className="tour-price-panel__rule" /><p>{t(locale, "details.dailyFeeAdded")}</p><Link className="button button-dark" href={guides[0] ? `/guides/${guides[0].id}?tourId=${encodeURIComponent(tour.id)}#request-booking` : "/guides"}>{t(locale, "details.chooseGuideAction")} <span aria-hidden="true">↗</span></Link></aside>
      </div>
      {related.length > 0 && <section className="section section-tours"><SectionHeading eyebrow={`MORE FROM ${tour.city.toLocaleUpperCase()}`} title="Keep exploring nearby." href={`/tours?city=${encodeURIComponent(tour.city)}`} linkLabel="All journeys in this destination" /><div className="tour-grid">{related.map((item) => <TourCard tour={item} key={item.id} locale={locale} />)}</div></section>}
    </main>
  </>;
}

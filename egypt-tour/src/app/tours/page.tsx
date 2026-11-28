import Link from "next/link";
import { Prisma } from "@prisma/client";
import { connection } from "next/server";
import { Header } from "@/components/header";
import { TourCard } from "@/components/marketplace-cards";
import { prisma } from "@/lib/prisma";
import { getLocale } from "@/lib/locale";
import { displayCity, t } from "@/lib/i18n";

export const instant = false;

export default async function ToursPage({ searchParams }: { searchParams: Promise<{ city?: string }> }) {
  await connection();
  const locale = await getLocale();
  const { city } = await searchParams;
  let tours: Prisma.TourGetPayload<{ include: { agency: true } }>[] = [];
  let cities: { city: string }[] = [];
  let available = true;
  try {
    [tours, cities] = await Promise.all([
      prisma.tour.findMany({ where: { isActive: true, agency: { status: "APPROVED" }, ...(city ? { city } : {}) }, include: { agency: true }, orderBy: [{ city: "asc" }, { name: "asc" }] }),
      prisma.tour.findMany({ where: { isActive: true, agency: { status: "APPROVED" } }, distinct: ["city"], select: { city: true }, orderBy: { city: "asc" } }),
    ]);
  } catch { available = false; }
  if (city && !cities.some((item) => item.city === city)) cities.unshift({ city });

  return <>
    <Header />
    <main className="page-shell page-shell--wide">
      <div className="page-intro-block"><p className="eyebrow">{t(locale, "tours.eyebrow")}</p><h1 className="page-title">{t(locale, "tours.title")}</h1><p className="page-intro">{t(locale, "tours.intro")}</p></div>
      <form className="filter-panel filter-panel--compact" action="/tours" method="get">
        <label><span>{t(locale, "common.destination")}</span><select name="city" defaultValue={city ?? ""}><option value="">{t(locale, "common.allDestinations")}</option>{cities.map((item) => <option key={item.city} value={item.city}>{displayCity(locale, item.city)}</option>)}</select></label>
        <button className="button button-dark" type="submit">{t(locale, "common.applyFilter")} <span aria-hidden="true">↗</span></button>
        {city && <Link className="filter-reset" href="/tours">{t(locale, "common.clearFilter")}</Link>}
      </form>
      {available && <div className="results-bar"><p>{tours.length} {tours.length === 1 ? t(locale, "tours.countOne") : t(locale, "tours.countMany")} {city ? `${t(locale, "tours.in")} ${displayCity(locale, city)}` : t(locale, "tours.toExplore")}</p>{city && <span className="pill">{city}</span>}</div>}
      {!available ? <div className="empty-state"><p>{t(locale, "common.unavailable")}</p></div>
        : tours.length ? <div className="tour-grid tour-grid--listing">{tours.map((tour) => <TourCard tour={tour} key={tour.id} locale={locale} />)}</div>
          : <div className="empty-state"><p>{city ? t(locale, "tours.noForCity") : t(locale, "common.noJourneys")}</p>{city && <Link className="text-link" href="/tours">{t(locale, "home.viewJourneys")} ↗</Link>}</div>}
    </main>
  </>;
}

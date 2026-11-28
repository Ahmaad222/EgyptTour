import Link from "next/link";
import { Prisma } from "@prisma/client";
import { connection } from "next/server";
import { Header } from "@/components/header";
import { GuideCard } from "@/components/marketplace-cards";
import { prisma } from "@/lib/prisma";
import { getLocale } from "@/lib/locale";
import { displayCity, t } from "@/lib/i18n";

export const instant = false;

export default async function GuidesPage({ searchParams }: { searchParams: Promise<{ city?: string; language?: string }> }) {
  await connection();
  const locale = await getLocale();
  const filters = await searchParams;
  let guides: Prisma.GuideProfileGetPayload<{ include: { agency: true } }>[] = [];
  let allGuides: { cities: string[]; languages: string[] }[] = [];
  let available = true;
  try {
    [guides, allGuides] = await Promise.all([
      prisma.guideProfile.findMany({ where: { status: "APPROVED", agency: { status: "APPROVED" }, ...(filters.city ? { cities: { has: filters.city } } : {}), ...(filters.language ? { languages: { has: filters.language } } : {}) }, include: { agency: true }, orderBy: { name: "asc" } }),
      prisma.guideProfile.findMany({ where: { status: "APPROVED", agency: { status: "APPROVED" } }, select: { cities: true, languages: true } }),
    ]);
  } catch { available = false; }
  const cities = [...new Set(allGuides.flatMap((guide) => guide.cities))].sort((a, b) => a.localeCompare(b));
  const languages = [...new Set(allGuides.flatMap((guide) => guide.languages))].sort((a, b) => a.localeCompare(b));
  if (filters.city && !cities.includes(filters.city)) cities.unshift(filters.city);
  if (filters.language && !languages.includes(filters.language)) languages.unshift(filters.language);

  return <>
    <Header />
    <main className="page-shell page-shell--wide">
      <div className="page-intro-block"><p className="eyebrow">{t(locale, "guides.eyebrow")}</p><h1 className="page-title">{t(locale, "guides.title")}</h1><p className="page-intro">{t(locale, "guides.intro")}</p></div>
      <form className="filter-panel" action="/guides" method="get">
        <label><span>{t(locale, "common.destination")}</span><select name="city" defaultValue={filters.city ?? ""}><option value="">{t(locale, "common.allDestinations")}</option>{cities.map((city) => <option key={city} value={city}>{displayCity(locale, city)}</option>)}</select></label>
        <label><span>{t(locale, "common.language")}</span><select name="language" defaultValue={filters.language ?? ""}><option value="">{t(locale, "common.anyLanguage")}</option>{languages.map((language) => <option key={language} value={language}>{language}</option>)}</select></label>
        <button className="button button-dark" type="submit">{t(locale, "common.applyFilters")} <span aria-hidden="true">↗</span></button>
        {(filters.city || filters.language) && <Link className="filter-reset" href="/guides">{t(locale, "common.clearFilters")}</Link>}
      </form>
      {available && <div className="results-bar"><p>{guides.length} {guides.length === 1 ? t(locale, "guides.countOne") : t(locale, "guides.countMany")} {filters.city || filters.language ? t(locale, "guides.match") : t(locale, "guides.toDiscover")}</p>{filters.city && <span className="pill">{filters.city}</span>}{filters.language && <span className="pill">{filters.language}</span>}</div>}
      {!available ? <div className="empty-state"><p>{t(locale, "common.unavailable")}</p></div>
        : guides.length ? <div className="guide-grid guide-grid--listing">{guides.map((guide) => <GuideCard guide={guide} key={guide.id} locale={locale} />)}</div>
          : <div className="empty-state"><p>{t(locale, "guides.noMatch")}</p>{(filters.city || filters.language) && <Link className="text-link" href="/guides">{t(locale, "guides.clearAndSee")} ↗</Link>}</div>}
    </main>
  </>;
}

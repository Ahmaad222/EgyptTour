import Link from "next/link";
import { Prisma } from "@prisma/client";
import { connection } from "next/server";
import { Header } from "@/components/header";
import { GuideCard } from "@/components/marketplace-cards";
import { prisma } from "@/lib/prisma";

export const instant = false;

export default async function GuidesPage({ searchParams }: { searchParams: Promise<{ city?: string; language?: string }> }) {
  await connection();
  const filters = await searchParams;
  let guides: Prisma.GuideProfileGetPayload<{ include: { agency: true } }>[] = [];
  let allGuides: { cities: string[]; languages: string[] }[] = [];
  let ratingRows: { guideId: string; _avg: { rating: number | null }; _count: { rating: number } }[] = [];
  let available = true;
  try {
    [guides, allGuides] = await Promise.all([
      prisma.guideProfile.findMany({ where: { status: "APPROVED", OR: [{ agency: { status: "APPROVED" } }, { agencyId: null }], ...(filters.city ? { cities: { has: filters.city } } : {}), ...(filters.language ? { languages: { has: filters.language } } : {}) }, include: { agency: true }, orderBy: { name: "asc" } }),
      prisma.guideProfile.findMany({ where: { status: "APPROVED", OR: [{ agency: { status: "APPROVED" } }, { agencyId: null }] }, select: { cities: true, languages: true } }),
      prisma.guideReview.groupBy({ by: ["guideId"], where: { status: "APPROVED" }, _avg: { rating: true }, _count: { rating: true } }),
    ]);
  } catch { available = false; }
  const ratingByGuide = new Map(ratingRows.map((row) => [row.guideId, { averageRating: row._avg.rating, reviewCount: row._count.rating }]));
  guides = guides.map((guide) => ({ ...guide, averageRating: ratingByGuide.get(guide.id)?.averageRating ?? null, reviewCount: ratingByGuide.get(guide.id)?.reviewCount ?? 0 }));
  const cities = [...new Set(allGuides.flatMap((guide) => guide.cities))].sort((a, b) => a.localeCompare(b));
  const languages = [...new Set(allGuides.flatMap((guide) => guide.languages))].sort((a, b) => a.localeCompare(b));
  if (filters.city && !cities.includes(filters.city)) cities.unshift(filters.city);
  if (filters.language && !languages.includes(filters.language)) languages.unshift(filters.language);

  return <>
    <Header />
    <main className="page-shell page-shell--wide">
      <div className="page-intro-block"><p className="eyebrow">THE PEOPLE WHO MAKE A PLACE</p><h1 className="page-title">Find your local guide.</h1><p className="page-intro">Get to know Egypt through the stories and expertise of independent local guides.</p></div>
      <form className="filter-panel" action="/guides" method="get">
        <label><span>DESTINATION</span><select name="city" defaultValue={filters.city ?? ""}><option value="">All destinations</option>{cities.map((city) => <option key={city} value={city}>{city}</option>)}</select></label>
        <label><span>LANGUAGE</span><select name="language" defaultValue={filters.language ?? ""}><option value="">Any language</option>{languages.map((language) => <option key={language} value={language}>{language}</option>)}</select></label>
        <button className="button button-dark" type="submit">Apply filters <span aria-hidden="true">↗</span></button>
        {(filters.city || filters.language) && <Link className="filter-reset" href="/guides">Clear filters</Link>}
      </form>
      {available && <div className="results-bar"><p>{guides.length} {guides.length === 1 ? "guide" : "guides"} {filters.city || filters.language ? "match your search" : "to discover"}</p>{filters.city && <span className="pill">{filters.city}</span>}{filters.language && <span className="pill">{filters.language}</span>}</div>}
      {!available ? <div className="empty-state"><p>The guide catalogue is unavailable at the moment.</p></div>
        : guides.length ? <div className="guide-grid guide-grid--listing">{guides.map((guide) => <GuideCard guide={guide} key={guide.id} />)}</div>
          : <div className="empty-state"><p>No approved guides match these filters yet.</p>{(filters.city || filters.language) && <Link className="text-link" href="/guides">Clear filters and see all guides ↗</Link>}</div>}
    </main>
  </>;
}

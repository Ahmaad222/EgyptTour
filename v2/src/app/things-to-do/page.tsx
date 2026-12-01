import Link from "next/link";
import { connection } from "next/server";
import { Header } from "@/components/header";
import { egyptAttractions } from "@/lib/egypt-discovery";

export const instant = false;

export default async function ThingsToDoPage({ searchParams }: { searchParams: Promise<{ q?: string; city?: string }> }) {
  await connection();
  const { q, city } = await searchParams;
  const query = q?.trim().toLocaleLowerCase() ?? "";
  const selectedCity = city?.trim().toLocaleLowerCase() ?? "";
  const rows = egyptAttractions.filter((item) =>
    (!query || item.name.toLocaleLowerCase().includes(query)) &&
    (!selectedCity || item.city.toLocaleLowerCase().includes(selectedCity) || selectedCity.includes(item.city.toLocaleLowerCase()))
  );
  return <>
    <Header />
    <main className="page-shell page-shell--wide things-page">
      <div className="page-intro-block"><p className="eyebrow">DISCOVER EGYPT</p><h1 className="page-title">Things to do in Egypt.</h1><p className="page-intro">Explore the attractions and places featured in our Egypt discovery guide, then find journeys offered by local partners.</p></div>
      <form className="filter-panel filter-panel--compact" action="/things-to-do" method="get">
        <label><span>ATTRACTION</span><input name="q" defaultValue={q ?? ""} placeholder="Search an attraction"/></label>
        <label><span>DESTINATION</span><input name="city" defaultValue={city ?? ""} placeholder="City or region"/></label>
        <button className="button button-dark" type="submit">Search places ↗</button>
        {(q || city) && <Link className="filter-reset" href="/things-to-do">Clear filters</Link>}
      </form>
      <p className="result-count">{rows.length} {rows.length === 1 ? "place" : "places"} in this discovery list</p>
      {rows.length ? <div className="things-grid">{rows.map((item, index) => <article className="things-card" key={item.name}>
        <span className="things-card__number">{String(index + 1).padStart(2, "0")}</span>
        <div><p className="eyebrow">{item.city}</p><h2>{item.name}</h2><p>Browse available local tours and experiences related to this place.</p><Link className="text-link" href={`/tours?q=${encodeURIComponent(item.name)}`}>Find matching journeys ↗</Link></div>
      </article>)}</div> : <div className="empty-state"><p>No places match this search.</p><Link className="text-link" href="/things-to-do">View all featured places ↗</Link></div>}
    </main>
  </>;
}

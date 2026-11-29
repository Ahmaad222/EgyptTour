"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";

type Translation = {
  locale: string; name: string; tagline: string | null; description: string;
  highlights: string[]; bestTimeToVisit: string | null; suggestedStay: string | null; visitTips: string[];
};
type Destination = {
  id: string; slug: string; city: string; region: string; name: string; description: string;
  isFeatured: boolean; isActive: boolean; sortOrder: number; translations: Translation[];
};
type FormValues = {
  slug: string; city: string; region: string; name: string; description: string;
  nameAr: string; descriptionAr: string; tagline: string; taglineAr: string;
  highlights: string[]; highlightsAr: string[]; bestTimeToVisit: string; bestTimeToVisitAr: string; suggestedStay: string; suggestedStayAr: string;
  visitTips: string[]; visitTipsAr: string[]; isFeatured: boolean; isActive: boolean; sortOrder: number;
};

const emptyValues: FormValues = {
  slug: "", city: "Cairo & Giza", region: "Greater Cairo", name: "", description: "",
  nameAr: "", descriptionAr: "", tagline: "", taglineAr: "", highlights: [], highlightsAr: [],
  bestTimeToVisit: "", bestTimeToVisitAr: "", suggestedStay: "", suggestedStayAr: "", visitTips: [], visitTipsAr: [],
  isFeatured: false, isActive: true, sortOrder: 100,
};
const splitList = (value: FormDataEntryValue | null) => String(value ?? "").split("\n").map((item) => item.trim()).filter(Boolean);

function valuesFromForm(form: HTMLFormElement): FormValues {
  const data = new FormData(form);
  return {
    slug: String(data.get("slug") ?? ""),
    city: String(data.get("city") ?? ""),
    region: String(data.get("region") ?? ""),
    name: String(data.get("name") ?? ""),
    description: String(data.get("description") ?? ""),
    nameAr: String(data.get("nameAr") ?? ""),
    descriptionAr: String(data.get("descriptionAr") ?? ""),
    tagline: String(data.get("tagline") ?? ""),
    taglineAr: String(data.get("taglineAr") ?? ""),
    highlights: splitList(data.get("highlights")),
    highlightsAr: splitList(data.get("highlightsAr")),
    bestTimeToVisit: String(data.get("bestTimeToVisit") ?? ""),
    bestTimeToVisitAr: String(data.get("bestTimeToVisitAr") ?? ""),
    suggestedStay: String(data.get("suggestedStay") ?? ""),
    suggestedStayAr: String(data.get("suggestedStayAr") ?? ""),
    visitTips: splitList(data.get("visitTips")),
    visitTipsAr: splitList(data.get("visitTipsAr")),
    isFeatured: data.get("isFeatured") === "on",
    isActive: data.get("isActive") === "on",
    sortOrder: Number(data.get("sortOrder") ?? 100),
  };
}

function initialValues(destination: Destination): FormValues {
  const en = destination.translations.find((item) => item.locale === "en");
  const ar = destination.translations.find((item) => item.locale === "ar");
  return {
    slug: destination.slug, city: destination.city, region: destination.region,
    name: en?.name ?? destination.name, description: en?.description ?? destination.description,
    nameAr: ar?.name ?? destination.name, descriptionAr: ar?.description ?? destination.description,
    tagline: en?.tagline ?? "", taglineAr: ar?.tagline ?? "",
    highlights: en?.highlights ?? [], highlightsAr: ar?.highlights ?? [],
    bestTimeToVisit: en?.bestTimeToVisit ?? "", bestTimeToVisitAr: ar?.bestTimeToVisit ?? "",
    suggestedStay: en?.suggestedStay ?? "", suggestedStayAr: ar?.suggestedStay ?? "",
    visitTips: en?.visitTips ?? [], visitTipsAr: ar?.visitTips ?? [],
    isFeatured: destination.isFeatured, isActive: destination.isActive, sortOrder: destination.sortOrder,
  };
}

function DestinationFields({ value }: { value?: Destination }) {
  const v = value ? initialValues(value) : emptyValues;
  return <>
    <div className="cms-form-grid">
      <label>English destination name<input name="name" defaultValue={v.name} required minLength={2}/></label>
      <label>Arabic destination name<input name="nameAr" defaultValue={v.nameAr} required minLength={2} dir="rtl"/></label>
      <label>City / search area<input name="city" defaultValue={v.city} required/></label>
      <label>Region group<input name="region" defaultValue={v.region} required/></label>
      <label>URL slug<input name="slug" defaultValue={v.slug} placeholder="auto-generated-from-name"/></label>
      <label>Sort order<input name="sortOrder" type="number" defaultValue={v.sortOrder}/></label>
    </div>
    <div className="cms-form-grid">
      <label>English description<textarea name="description" defaultValue={v.description} required minLength={10}/></label>
      <label>Arabic description<textarea name="descriptionAr" defaultValue={v.descriptionAr} required minLength={10} dir="rtl"/></label>
      <label>English short tagline<input name="tagline" defaultValue={v.tagline}/></label>
      <label>Arabic short tagline<input name="taglineAr" defaultValue={v.taglineAr} dir="rtl"/></label>
      <label>Highlights (English, one per line)<textarea name="highlights" defaultValue={v.highlights.join("\n")}/></label>
      <label>Highlights (Arabic, one per line)<textarea name="highlightsAr" defaultValue={v.highlightsAr.join("\n")} dir="rtl"/></label>
      <label>Best time to visit (English)<input name="bestTimeToVisit" defaultValue={v.bestTimeToVisit}/></label>
      <label>أفضل وقت للزيارة (العربية)<input name="bestTimeToVisitAr" defaultValue={v.bestTimeToVisitAr} dir="rtl"/></label>
      <label>Suggested stay (English)<input name="suggestedStay" defaultValue={v.suggestedStay}/></label>
      <label>مدة الزيارة المقترحة (العربية)<input name="suggestedStayAr" defaultValue={v.suggestedStayAr} dir="rtl"/></label>
      <label>Visit tips (English, one per line)<textarea name="visitTips" defaultValue={v.visitTips.join("\n")}/></label>
      <label>Visit tips (Arabic, one per line)<textarea name="visitTipsAr" defaultValue={v.visitTipsAr.join("\n")} dir="rtl"/></label>
    </div>
    <div className="cms-flags">
      <label><input name="isFeatured" type="checkbox" defaultChecked={v.isFeatured}/> Feature on discovery pages</label>
      <label><input name="isActive" type="checkbox" defaultChecked={v.isActive}/> Published and visible</label>
    </div>
  </>;
}

export function AdminCmsPanel() {
  const [destinations, setDestinations] = useState<Destination[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [query, setQuery] = useState("");
  const load = useCallback(async () => {
    const response = await fetch("/api/admin/destinations", { cache: "no-store" });
    const body = await response.json();
    if (!response.ok) throw new Error(body.error || "Unable to load destination content.");
    setDestinations(body.destinations || []);
  }, []);
  useEffect(() => {
    let active = true;
    void fetch("/api/admin/destinations", { cache: "no-store" })
      .then(async (response) => {
        const body = await response.json();
        if (!response.ok) throw new Error(body.error || "Unable to load destination content.");
        if (active) setDestinations(body.destinations || []);
      })
      .catch((e) => { if (active) setError(e instanceof Error ? e.message : "Unable to load content."); });
    return () => { active = false; };
  }, []);

  async function save(path: string, payload: FormValues, method: "POST" | "PATCH") {
    setBusy(true); setError(""); setMessage("");
    try {
      const response = await fetch(path, { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
      const body = await response.json();
      if (!response.ok) throw new Error(body.error || "Could not save destination.");
      setMessage(method === "POST" ? "Destination created." : "Destination updated.");
      await load();
      return true;
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not save destination.");
      return false;
    } finally { setBusy(false); }
  }

  async function create(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    if (await save("/api/admin/destinations", valuesFromForm(form), "POST")) form.reset();
  }
  async function update(event: FormEvent<HTMLFormElement>, id: string) {
    event.preventDefault();
    await save(`/api/admin/destinations/${id}`, valuesFromForm(event.currentTarget), "PATCH");
  }
  async function togglePublish(destination: Destination) {
    const current = initialValues(destination);
    await save(`/api/admin/destinations/${destination.id}`, { ...current, isActive: !destination.isActive }, "PATCH");
  }

  const visible = destinations.filter((item) => [item.name, item.translations.find((translation) => translation.locale === "ar")?.name || "", item.city, item.region, item.slug].join(" ").toLowerCase().includes(query.toLowerCase()));
  const published = destinations.filter((item) => item.isActive).length;
  const featured = destinations.filter((item) => item.isFeatured && item.isActive).length;
  const regions = new Set(destinations.map((item) => item.region)).size;

  return <div className="admin-cms">
    <div className="admin-cms__intro"><div><p className="eyebrow">CONTENT STUDIO · PHASE 5</p><h1 className="page-title">Egypt, curated by locals.</h1><p>Manage the destination catalogue that powers discovery, destination guides and private-tour search.</p></div><div className="admin-cms__actions"><a className="button button-outline" href="/admin/commissions">Commission rules & ledger</a><span className="admin-cms__mark">ET / CMS</span></div></div>
    {error && <p className="form-error" role="alert">{error}</p>}
    {message && <p className="message" role="status">{message}</p>}
    <div className="metric-row"><div className="metric"><span>Destinations</span><strong>{destinations.length}</strong></div><div className="metric"><span>Published</span><strong>{published}</strong></div><div className="metric"><span>Featured</span><strong>{featured}</strong></div><div className="metric"><span>Regions</span><strong>{regions}</strong></div></div>
    <section className="panel">
      <div className="panel-heading-row"><div><p className="eyebrow">CATALOGUE MANAGEMENT</p><h2>Add a destination</h2></div><span className="pill">English + Arabic</span></div>
      <form className="cms-form" onSubmit={create}><DestinationFields/><button className="button button-dark" type="submit" disabled={busy}>{busy ? "Saving…" : "Create destination"}</button></form>
    </section>
    <section className="panel">
      <div className="panel-heading-row"><div><p className="eyebrow">LIVE CATALOGUE</p><h2>Manage destinations</h2></div><span className="table-count">{visible.length} records</span></div>
      <label className="cms-search">Search destinations<input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search by name, city or region"/></label>
      <div className="cms-destination-list">
        {visible.map((destination) => <details className="cms-destination" key={destination.id}>
          <summary><span><strong>{destination.name}</strong><small>{destination.city} · {destination.region} · /{destination.slug}</small></span><span className={destination.isActive ? "status-pill status-pill--approved" : "status-pill status-pill--suspended"}>{destination.isActive ? "PUBLISHED" : "DRAFT"}</span></summary>
          <form className="cms-form" onSubmit={(event) => update(event, destination.id)}><DestinationFields value={destination}/><div className="button-row"><button className="button button-dark" type="submit" disabled={busy}>Save changes</button><button className="button button-outline" type="button" disabled={busy} onClick={() => void togglePublish(destination)}>{destination.isActive ? "Unpublish" : "Publish"}</button></div></form>
        </details>)}
        {!visible.length && <p className="empty-state">No destinations match this search.</p>}
      </div>
    </section>
  </div>;
}

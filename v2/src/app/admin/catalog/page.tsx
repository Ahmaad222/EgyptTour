import { priceVersion } from "@/lib/catalog-price";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { canManageCatalog, catalogStatus } from "@/lib/catalog-review";
import { CatalogForm, TourRows } from "./editor";
import "./catalog.css";

export const instant = false;
const sections = ["destinations", "regions", "attractions", "categories", "tours", "pricing", "research"] as const;
function Field({ name, label, value, multi, type = "text" }: { name: string; label: string; value?: string | number | null; multi?: boolean; type?: string }) {
  return <label>{label}{multi ? <textarea name={name} defaultValue={value ?? ""}/> : <input name={name} type={type} step={name === "price" ? ".01" : undefined} defaultValue={value ?? ""}/>}</label>;
}
function Pick({ name, label, value, options }: { name: string; label: string; value?: string | null; options: { id: string; name: string }[] }) {
  return <label>{label}<select name={name} defaultValue={value ?? ""}><option value="">Select…</option>{options.map(o => <option key={o.id} value={o.id}>{o.name}</option>)}</select></label>;
}
function Check({ name, label, value }: { name: string; label: string; value?: boolean }) {
  return <label className="catalog-admin-check"><input type="checkbox" name={name} defaultChecked={value}/>{label}</label>;
}
const choices = (values: readonly string[]) => values.map(name => ({ id: name, name }));

export default async function Catalog({ searchParams }: { searchParams: Promise<{ section?: string; id?: string; benchmark?: string }> }) {
  if (!canManageCatalog((await getSession())?.platformRole)) redirect("/admin/login");
  const query = await searchParams;
  const section = sections.find(s => s === query.section) ?? "destinations";
  const id = query.id || undefined;
  const [destinations, regions, attractions, tours, agencies, categories] = await Promise.all([
    prisma.destination.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true } }),
    prisma.catalogRegion.findMany({ orderBy: { name: "asc" } }),
    prisma.attraction.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true } }),
    prisma.tour.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true } }),
    prisma.agency.findMany({ where: { status: "APPROVED" }, select: { id: true, name: true } }),
    prisma.tourCategory.findMany({ orderBy: { name: "asc" } }),
  ]);
  const taxonomy = section === "regions" || section === "categories";
  const editingTour = section === "tours" || section === "pricing";
  const entries = section === "regions" ? regions : section === "categories" ? categories : editingTour ? tours : section === "attractions" ? attractions : destinations;
  const [d, a, t, benchmarks, sample] = await Promise.all([
    id && section === "destinations" ? prisma.destination.findUnique({ where: { id }, include: { destinationTranslations: true } }) : null,
    id && section === "attractions" ? prisma.attraction.findUnique({ where: { id } }) : null,
    id && editingTour ? prisma.tour.findUnique({ where: { id }, include: { tourTranslations: true, variants: true, tourItineraryStops: { orderBy: [{ dayNumber: "asc" }, { position: "asc" }] } } }) : null,
    section === "research" ? prisma.competitorBenchmark.findMany({ orderBy: [{ destinationName: "asc" }, { workingTitle: "asc" }] }) : [],
    query.benchmark ? prisma.competitorBenchmark.findUnique({ where: { id: query.benchmark } }) : null,
  ]);
  const translation = (d?.destinationTranslations ?? t?.tourTranslations)?.find(tr => tr.locale === "ar");
  const current = d ?? a ?? t;
  const term = section === "regions" ? "region" : section === "categories" ? "category" : editingTour ? "tour" : section === "attractions" ? "attraction" : "destination";
  const taxonomyRow = taxonomy ? entries.find(e => e.id === id) : null;
  const history = t ? await prisma.auditLog.findMany({ where: { entityType: "Tour", entityId: t.id, action: "CATALOG_PRICE_CHANGED" }, include: { actor: { select: { name: true } } }, orderBy: { createdAt: "desc" } }) : [];
  const references = t ? await prisma.competitorBenchmark.findMany({ where: { tourId: t.id }, orderBy: { capturedOn: "desc" } }) : [];
  return <main className="catalog-admin-page"><header><Link href="/dashboard">← Dashboard</Link><h1>Catalog management</h1></header>
    <nav aria-label="Catalog sections">{sections.map(s => <Link aria-current={section === s ? "page" : undefined} key={s} href={"/admin/catalog?section="+s}>{s}</Link>)}</nav>
    {section === "research" ? <section><h2>Internal research</h2><p>Observed starting prices are private market references. Management sets EgyptTour selling prices separately.</p>
      <table><thead><tr>{["Working title","Sample","Observed price","Capture date","Source","Review"].map(h => <th key={h}>{h}</th>)}</tr></thead>
      <tbody>{benchmarks.map(b => <tr key={b.id}><td>{b.workingTitle}</td><td>{b.sampleType}</td><td>{b.amount?.toString() ?? "Unknown"} {b.currency}</td><td>{b.capturedOn.toISOString().slice(0,10)}</td>
      <td><a href={b.sourceUrl} rel="noreferrer">Source page</a></td><td>{b.possibleDuplicate && "Possible duplicate · "}<Link href={b.tourId ? "/admin/catalog?section=tours&id="+b.tourId : "/admin/catalog?section=tours&benchmark="+b.id}>{b.tourId ? "Edit tour" : "Review for tour"}</Link></td></tr>)}</tbody></table></section> :
    <div className="catalog-admin-layout"><aside><Link href={"/admin/catalog?section="+section}>+ Create {term}</Link>
      {entries.map(e => <Link key={e.id} aria-current={e.id === id ? "page" : undefined} href={"/admin/catalog?section="+section+"&id="+e.id}>{e.name}</Link>)}</aside>
    <section><h2>{current || taxonomyRow ? "Edit" : "Create"} {term}</h2>
    {sample && !current && tours.length > 0 && <form method="get" className="inline-form"><input type="hidden" name="section" value="tours"/>
      <input type="hidden" name="benchmark" value={sample.id}/><Pick name="id" label="Link observation to an existing tour" options={tours}/>
      <button type="submit">Review selected tour</button></form>}
    {taxonomy ? <CatalogForm key={section + id}><input type="hidden" name="section" value={section}/><input type="hidden" name="id" value={taxonomyRow?.id ?? ""}/><Field name="name" label="Name" value={taxonomyRow?.name}/></CatalogForm> : <CatalogForm key={[section,id,query.benchmark].join("/")}>
      <input type="hidden" name="section" value={editingTour ? "tours" : section}/><input type="hidden" name="id" value={current?.id ?? ""}/>
      <input type="hidden" name="benchmark" value={sample?.id ?? ""}/>
      <Field name="name" label="English name" value={current?.name ?? sample?.workingTitle}/><Field name="description" label="English description" value={current?.description} multi/>
      <Field name="arabicName" label="Arabic name" value={a?.arabicName ?? translation?.name}/><Field name="arabicDescription" label="Arabic description" multi value={a?.arabicDescription ?? translation?.description}/>
      {section === "destinations" ? <><Field name="city" label="City" value={d?.city}/><Pick name="regionId" label="Region" value={d?.regionId} options={regions}/>
        <Field name="sortOrder" label="Sort order" type="number" value={d?.sortOrder ?? 0}/><Check name="isFeatured" label="Featured" value={d?.isFeatured}/><Check name="isActive" label="Active" value={d?.isActive}/></> :
        <><Pick name="destinationId" label="Destination" options={destinations} value={a?.destinationId ?? t?.destinationId ?? destinations.find(d => d.name === sample?.destinationName)?.id}/>
        <Pick name="reviewStatus" label="Review status" value={a?.reviewStatus ?? t?.reviewStatus ?? "DRAFT"} options={choices(catalogStatus.options)}/></>}
      {editingTour && <><Pick name="agencyId" label="Operating agency" options={agencies} value={t?.agencyId}/>
        <label>Category<input name="categoryName" list="categories" defaultValue={t?.category ?? ""}/></label><datalist id="categories">{categories.map(c => <option key={c.id}>{c.name}</option>)}</datalist>
        <Pick name="kind" label="Journey type" options={choices(["TOUR","CRUISE"])} value={t?.kind}/>
        <Field name="duration" label="Duration" value={t?.duration}/><Field name="durationDays" type="number" label="Number of days" value={t?.durationDays}/>
        <Field name="maxPartySize" type="number" label="Maximum group size" value={t?.maxPartySize}/><Pick name="access" label="Tour access" options={choices(["Shared","Private"])} value={t?.isPrivate == null ? null : t.isPrivate ? "Private" : "Shared"}/>
        <Field name="meetingPoint" label="Meeting point" value={t?.meetingPoint}/><Field name="pickupInfo" label="Pickup arrangements" value={t?.pickupInfo}/>
        <Field name="included" label="Inclusions (one per line)" multi value={t?.included.join("\n")}/><Field name="excluded" label="Exclusions (one per line)" multi value={t?.excluded.join("\n")}/>
        <Field name="guideLanguages" label="Guide languages (one per line)" multi value={t?.guideLanguages.join("\n")}/>
        <Check name="availabilityReviewed" label="Management has verified guide availability" value={t?.availabilityReviewed}/>
        <Field name="imagePath" label="Licensed image path under /images/" value={t?.imagePath}/><Field name="imageRights" label="Image ownership or licence reference" value={t?.imageRights}/>
        <h3>Price management</h3><p>{t?.price == null ? "Price not set" : t.priceApproved ? "Price approved" : "Price pending approval"}</p>
        <Field name="validFrom" label="Price valid from" type="date" value={t?.validFrom?.toISOString().slice(0,10)}/>
        <Field name="validUntil" label="Price valid through" type="date" value={t?.validUntil?.toISOString().slice(0,10)}/>
        <Field name="priceReason" label="Reason for price change"/>
        <Field name="price" type="number" label="EgyptTour selling price" value={t?.price?.toString()}/><Field name="currency" label="Currency" value={t?.currency}/>
        <Pick name="pricingModel" label="Price basis" options={choices(["PER_GROUP","PER_PERSON"])} value={t?.pricingModel}/>
        <input type="hidden" name="priceVersion" value={t ? priceVersion(t) : ""}/>
        <label>Price approval<select name="approval" defaultValue="keep"><option value="keep">Retain approval only for unchanged prices</option><option value="approve">Approve these prices</option><option value="pending">Mark pending approval</option></select></label>
        <TourRows initialStops={t?.tourItineraryStops.map(({ title,description,dayNumber,startTime }) => ({ title,description,dayNumber,startTime })) ?? []}
          initialVariants={t?.variants.map(v => ({ isExtra:v.isExtra, label:v.label, price:v.price?.toString() ?? null, currency:v.currency, priceBasis:v.priceBasis, isPrivate:v.isPrivate })) ?? []}/>
      </>}
    </CatalogForm>}
    {t && <><h3>Price change history</h3>{history.length === 0 && <p>No recorded price changes.</p>}{history.map(h => <details key={h.id}><summary>{h.createdAt.toISOString()} · {h.actor?.name ?? "Management"}</summary><pre>{JSON.stringify(h.metadata,null,2)}</pre></details>)}
    <h3>Private benchmarks</h3>{references.map(r => <p key={r.id}>{r.source} · {r.amount?.toString() ?? "Unknown"} {r.currency} · {r.capturedOn.toISOString().slice(0,10)}</p>)}</>}
    </section></div>}
  </main>;
}

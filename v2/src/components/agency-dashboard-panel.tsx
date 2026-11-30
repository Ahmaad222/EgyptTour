"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { formatCairoDate } from "@/lib/dates";

type Member = { agencyId: string; role: string; agency: { name: string; status: string } };
type User = { id: string; name: string; email: string; platformRole: string; emailVerifiedAt?: Date | string | null; memberships: Member[] };
type Guide = { id: string; name: string; status: string; cities: string[]; languages: string[]; pricePerDay: string; workingDays: { weekday: number }[]; blockedDates: { date: string; reason: string | null }[] };
type Booking = { id: string; status: string; startDate: string; endDate: string; estimatedPrice: string; finalPrice: string | null; guide: { name: string }; agency: { name: string }; tourist?: { name: string }; tour?: { name: string } | null };
type Agency = { id: string; name: string; status: string; city: string; description?: string | null; phone?: string; address?: string; licenseNumber?: string; members: { role: string; user: { id: string; name: string; email: string } }[]; guides: Guide[]; tours: { id: string; name: string; description?: string; city: string; kind?: string; price?: string; duration?: string; durationDays?: number; isActive?: boolean }[]; bookings: Booking[]; documents: { id: string; fileName: string }[] };
type Payload = { agencies?: Agency[]; guides?: (Guide & { agency: { name: string; status: string } })[]; bookings?: Booking[]; users?: { id: string; name: string; email: string; platformRole: string; isActive: boolean }[]; logs?: { id: string; action: string; entityType: string; entityId: string; reason: string | null; createdAt: string }[]; requests?: RequestRow[]; favorites?: { id: string; guide: { id: string; name: string; agency: { name: string } } }[] };
type RequestRow = { id: string; city: string; language: string; startDate: string; endDate: string; suggestions: { id: string; guide: { name: string; pricePerDay: string; agency: { name: string } }; booking?: { status: string } | null }[] };

export function AgencyDashboardPanel({ user }: { user: User }) {
  const [data, setData] = useState<Payload>({});
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [activeAgencyId, setActiveAgencyId] = useState(() => user.memberships.length === 1 ? user.memberships[0].agencyId : "");
  const [activeArea, setActiveArea] = useState<"tourist" | "agency">(() => user.memberships.length === 1 ? "agency" : "tourist");
  const router = useRouter();
  const requestPath = user.platformRole !== "SUPER_ADMIN" && !user.emailVerifiedAt ? ""
    : user.platformRole === "SUPER_ADMIN" ? "/api/admin"
    : activeArea === "agency" && activeAgencyId ? `/api/agency?agencyId=${encodeURIComponent(activeAgencyId)}`
    : activeArea === "agency" ? ""
    : "/api/bookings?scope=personal";
  const load = useCallback(async () => {
    if (!requestPath) return;
    const response = await fetch(requestPath);
    const body = await response.json();
    if (!response.ok) throw new Error(body.error || "Unable to load your workspace.");
    setData(body);
  }, [requestPath]);
  useEffect(() => {
    if (!requestPath) return;
    let active = true;
    void fetch(requestPath).then((response) => response.json()).then((body) => {
      if (!active) return;
      if (body.error) setError(body.error); else setData(body);
    }).catch(() => { if (active) setError("Unable to load your workspace."); });
    return () => { active = false; };
  }, [requestPath]);
  async function call(path: string, body: unknown, method = "POST") {
    setBusy(true); setMessage(""); setError("");
    try {
      const response = await fetch(path, { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Request failed.");
      setMessage(result.message || "Saved successfully."); await load(); router.refresh(); return result;
    } catch (e) { setError(e instanceof Error ? e.message : "Request failed."); return null; }
    finally { setBusy(false); }
  }
  async function logout() { await fetch("/api/auth/logout", { method: "POST" }); router.push("/"); router.refresh(); }
  function changeAgency(agencyId: string) {
    setActiveAgencyId(agencyId);
  }
  function changeArea(area: "tourist" | "agency") {
    setActiveArea(area);
  }
  return <>
    <div className="dashboard-head"><div><p className="eyebrow">YOUR EGYPT TOUR WORKSPACE</p><h1 className="page-title">Welcome, {user.name.split(" ")[0]}.</h1><p className="dashboard-head__caption">Your bookings, saved guides and travel plans in one place.</p></div><button className="button button-outline" onClick={logout}>Log out</button></div>
    {!user.emailVerifiedAt && <div className="notice">Verify your email before creating bookings or changing agency data. In development, open the link printed in the Next.js server console.</div>}
    {user.platformRole !== "SUPER_ADMIN" && user.memberships.length > 0 && <section className="panel workspace-switcher" aria-label="Workspace selection"><p className="eyebrow">ACCOUNT WORKSPACES</p><h2>Choose a workspace</h2><div className="button-row"><button className={`button ${activeArea === "tourist" ? "button-dark" : "button-outline"}`} onClick={() => changeArea("tourist")}>Tourist area</button><button className={`button ${activeArea === "agency" ? "button-dark" : "button-outline"}`} onClick={() => changeArea("agency")}>Agency area</button></div>{activeArea === "agency" && <label>Agency workspace<select value={activeAgencyId} onChange={(event) => changeAgency(event.target.value)}><option value="">Select an agency</option>{user.memberships.map((membership) => <option key={membership.agencyId} value={membership.agencyId}>{membership.agency.name} · {membership.role}</option>)}</select></label>}</section>}
    {error && <p className="form-error" role="alert">{error}</p>}{message && <p className="message" role="status">{message}</p>}
    {user.platformRole === "SUPER_ADMIN" ? <AdminPanel data={data} call={call} busy={busy}/> : activeArea === "agency" ? activeAgencyId ? <AgencyPanel agency={data.agencies?.find((a) => a.id === activeAgencyId)} user={user} call={call} refresh={load} busy={busy}/> : <div className="empty">Select an agency workspace to continue.</div> : <TouristPanel data={data} user={user} call={call} busy={busy}/>}
  </>;
}

function AdminPanel({ data, call, busy }: { data: Payload; call: (p: string, b: unknown, m?: string) => Promise<unknown>; busy: boolean }) {
  const agencies = data.agencies || []; const guides = data.guides || []; const bookings = data.bookings || [];
  return <>
    <div className="metric-row"><Metric label="Agencies" value={agencies.length}/><Metric label="Guides" value={guides.length}/><Metric label="Bookings" value={bookings.length}/><Metric label="Users" value={data.users?.length || 0}/></div>
    <section className="panel"><h2>Agency applications</h2><div className="table-wrap"><table><thead><tr><th>Agency</th><th>Owner</th><th>City</th><th>Status</th><th>Review</th></tr></thead><tbody>{agencies.map((a) => <tr key={a.id}><td>{a.name}</td><td>{a.members.find((m) => m.role === "OWNER")?.user.email}</td><td>{a.city}</td><td>{a.status}</td><td><Action onClick={() => call(`/api/admin/agencies/${a.id}`, {status:"APPROVED"}, "PATCH")} disabled={busy}>Approve</Action><Action onClick={() => call(`/api/admin/agencies/${a.id}`, {status:"REJECTED"}, "PATCH")} disabled={busy}>Reject</Action>{a.status === "APPROVED" && <Action onClick={() => call(`/api/admin/agencies/${a.id}`, {status:"SUSPENDED",reason:"Administrative review"}, "PATCH")} disabled={busy}>Suspend</Action>}{a.documents.map((d) => <a key={d.id} className="text-link" href={`/api/documents/${d.id}`}>{d.fileName} ↓</a>)}</td></tr>)}</tbody></table></div></section>
    <section className="panel"><h2>Guide review</h2><div className="table-wrap"><table><thead><tr><th>Guide</th><th>Agency</th><th>Where</th><th>Status</th><th>Actions</th></tr></thead><tbody>{guides.map((g) => <tr key={g.id}><td>{g.name}</td><td>{g.agency.name}</td><td>{g.cities.join(", ")}</td><td>{g.status}</td><td><Action onClick={() => call(`/api/admin/guides/${g.id}`, {status:"APPROVED"}, "PATCH")} disabled={busy}>Approve</Action><Action onClick={() => call(`/api/admin/guides/${g.id}`, {status:"REJECTED"}, "PATCH")} disabled={busy}>Reject</Action>{g.status==="APPROVED"&&<Action onClick={() => call(`/api/admin/guides/${g.id}`, {status:"SUSPENDED",reason:"Administrative review"}, "PATCH")} disabled={busy}>Suspend</Action>}</td></tr>)}</tbody></table></div></section>
    <Bookings rows={bookings} role="admin" call={call}/>
    <section className="panel"><h2>Users</h2><div className="table-wrap"><table><thead><tr><th>Name</th><th>Email</th><th>Role</th><th>Access</th></tr></thead><tbody>{(data.users||[]).map((u) => <tr key={u.id}><td>{u.name}</td><td>{u.email}</td><td>{u.platformRole}</td><td><Action onClick={() => call(`/api/admin/users/${u.id}`, {status:u.isActive?"SUSPENDED":"ACTIVE"}, "PATCH")}>{u.isActive?"Suspend":"Restore"}</Action></td></tr>)}</tbody></table></div></section>
    <section className="panel"><h2>Audit log</h2><div className="table-wrap"><table><thead><tr><th>When</th><th>Action</th><th>Record</th><th>Reason</th></tr></thead><tbody>{(data.logs||[]).map((log) => <tr key={log.id}><td>{new Date(log.createdAt).toLocaleString()}</td><td>{log.action}</td><td>{log.entityType} · {log.entityId}</td><td>{log.reason}</td></tr>)}</tbody></table></div></section>
  </>;
}

function AgencyPanel({ agency, user, call, refresh, busy }: { agency?: Agency; user: User; call: (p:string,b:unknown,m?:string)=>Promise<unknown>; refresh:()=>Promise<void>; busy:boolean }) {
  if (!agency) return <div className="empty">Agency details are not available.</div>;
  const owner = agency.members.some((m) => m.user.id === user.id && m.role === "OWNER");
  return <>
    <div className="metric-row"><Metric label="Agency status" value={agency.status}/><Metric label="Guides" value={agency.guides.length}/><Metric label="Trips" value={agency.tours.length}/><Metric label="Requests" value={agency.bookings.filter((b) => b.status === "PENDING_AGENCY").length}/></div>
    <div className="dashboard-shortcuts dashboard-shortcuts--agency" aria-label="Agency shortcuts"><Link href="/guides"><span>01</span><strong>Public guide directory</strong><small>Preview approved guide profiles</small></Link><Link href="/tours"><span>02</span><strong>Journey marketplace</strong><small>See published agency journeys</small></Link><Link href="/destinations"><span>03</span><strong>Destination brochures</strong><small>Explore the destination catalogue</small></Link></div>
    <section className="panel"><div className="panel-heading-row"><div><p className="eyebrow">AGENCY WORKSPACE · {agency.city}</p><h2>{agency.name}</h2></div><span className={`status-pill status-pill--${agency.status.toLowerCase()}`}>{agency.status}</span></div>{agency.status !== "APPROVED" && <p className="form-hint">Your agency awaits approval; listings remain private until then.</p>}<p className="workspace-note">Guide profiles are managed here by the agency team. Guides do not sign in to a separate dashboard in this release.</p><h3>Team</h3>{agency.members.map((m) => <p className="form-hint" key={m.user.id}>{m.user.name} · {m.user.email} · {m.role} {owner&&m.role==="STAFF"&&<Action onClick={()=>call("/api/agency/members",{agencyId:agency.id,userId:m.user.id},"DELETE")}>Remove staff</Action>}</p>)}{owner && <form className="inline-form" action={async (f) => { await call("/api/agency/members", {agencyId:agency.id,email:f.get("email")}); }}><label>Invite registered staff by email<input name="email" type="email" required/></label><button className="button button-outline">Add staff</button></form>}<h3>Agency profile</h3><AgencyEdit agency={agency} save={(body)=>call("/api/agency",body,"PATCH")}/></section>
    <section className="panel"><h2>Add a guide</h2><form className="inline-form" action={async (f) => { await call(`/api/guides?agencyId=${agency.id}`, {name:f.get("name"),bio:f.get("bio"),yearsExperience:Number(f.get("years")),languages:String(f.get("languages")).split(",").map(x=>x.trim()).filter(Boolean),cities:String(f.get("cities")).split(",").map(x=>x.trim()).filter(Boolean),pricePerDay:Number(f.get("price")),currency:"USD",workingDays:[0,1,2,3,4,5,6]}); }}><label>Name<input name="name" required/></label><label>Bio<input name="bio" required/></label><label>Experience years<input name="years" type="number" min="0" required/></label><label>Languages, comma separated<input name="languages" placeholder="English, Arabic" required/></label><label>Cities, comma separated<input name="cities" placeholder="Luxor, Aswan" required/></label><label>Daily price USD<input name="price" type="number" min="0" step="0.01" required/></label><button className="button button-dark" disabled={busy}>Add guide</button></form></section>
    <section className="panel"><h2>Guides & private documents</h2>{agency.guides.map((g) => <div className="listing-card" key={g.id}><h3>{g.name} <span className="pill">{g.status}</span></h3><p>{g.cities.join(" · ")} · {g.languages.join(" · ")} · ${Number(g.pricePerDay).toFixed(2)}/day</p><GuideEdit guide={g} save={(body)=>call(`/api/guides/${g.id}`,body,"PATCH")}/><Availability guide={g} save={(body) => call(`/api/guides/${g.id}/availability`, body, "PUT")}/><Upload agencyId={agency.id} guideId={g.id} onDone={()=>{void refresh();}}/></div>)}</section>
    <section className="panel"><h2>Publish a journey</h2><form className="inline-form" action={async (f) => { await call("/api/tours", {agencyId:agency.id,name:f.get("name"),description:f.get("description"),city:f.get("city"),kind:f.get("kind"),price:Number(f.get("price")),duration:f.get("duration"),durationDays:Number(f.get("days")),currency:"USD"}); }}><label>Name<input name="name" required/></label><label>Description<input name="description" required/></label><label>City<select name="city">{["Cairo & Giza","Luxor","Aswan","Upper Egypt","Nile cruises"].map(c=><option key={c}>{c}</option>)}</select></label><label>Kind<select name="kind"><option>TOUR</option><option>CRUISE</option></select></label><label>Fixed price USD<input name="price" type="number" min="0" step="0.01" required/></label><label>Duration<input name="duration" placeholder="1 day" required/></label><label>Duration days<input name="days" type="number" min="1" defaultValue="1" required/></label><button className="button button-dark" disabled={busy}>Create trip</button></form><h3>Your trips</h3>{agency.tours.map(t=><div className="listing-card" key={t.id}><p>{t.name} · ${Number(t.price||0).toFixed(2)} USD</p><TourEdit tour={t} save={(body)=>call(`/api/tours/${t.id}`,body,"PATCH")}/></div>)}</section>
    <Bookings rows={agency.bookings} role="agency" call={call}/>
    <section className="panel"><h2>Agency documents</h2><Upload agencyId={agency.id} onDone={()=>{void refresh();}}/>{agency.documents.map((d)=><p key={d.id}><Link className="text-link" href={`/api/documents/${d.id}`}>{d.fileName} · private download ↗</Link></p>)}</section>
  </>;
}

function AgencyEdit({agency,save}:{agency:Agency;save:(data:unknown)=>Promise<unknown>}){return <form className="inline-form" action={async f=>{await save({agencyId:agency.id,name:f.get("name"),description:f.get("description"),phone:f.get("phone"),address:f.get("address"),city:f.get("city")});}}><label>Name<input name="name" defaultValue={agency.name} required/></label><label>Description<input name="description" defaultValue={agency.description||""}/></label><label>Phone<input name="phone" defaultValue={agency.phone||""} required/></label><label>Address<input name="address" defaultValue={agency.address||""} required/></label><label>City<input name="city" defaultValue={agency.city} required/></label><button className="button button-outline">Save agency profile</button></form>;}
function GuideEdit({guide,save}:{guide:Guide;save:(data:unknown)=>Promise<unknown>}){return <details><summary>Edit guide profile</summary><form className="inline-form" action={async f=>{await save({name:f.get("name"),bio:f.get("bio"),yearsExperience:Number(f.get("years")),languages:String(f.get("languages")).split(",").map(x=>x.trim()).filter(Boolean),cities:String(f.get("cities")).split(",").map(x=>x.trim()).filter(Boolean),pricePerDay:Number(f.get("price")),currency:"USD"});}}><label>Name<input name="name" defaultValue={guide.name} required/></label><label>Bio<input name="bio" required/></label><label>Years experience<input name="years" type="number" min="0" required/></label><label>Languages<input name="languages" defaultValue={guide.languages.join(", ")} required/></label><label>Cities<input name="cities" defaultValue={guide.cities.join(", ")} required/></label><label>Daily USD<input name="price" type="number" min="0" step="0.01" defaultValue={guide.pricePerDay} required/></label><button className="button button-outline">Save guide</button></form><p className="form-hint">Agency edits return the guide to pending review.</p></details>;}
function TourEdit({tour,save}:{tour:Agency["tours"][number];save:(data:unknown)=>Promise<unknown>}){return <details><summary>Edit journey</summary><form className="inline-form" action={async f=>{await save({name:f.get("name"),description:f.get("description"),city:f.get("city"),kind:f.get("kind"),price:Number(f.get("price")),duration:f.get("duration"),durationDays:Number(f.get("days")),isActive:f.get("active")==="on",currency:"USD"});}}><label>Name<input name="name" defaultValue={tour.name} required/></label><label>Description<input name="description" defaultValue={tour.description||""} required/></label><label>City<input name="city" defaultValue={tour.city} required/></label><label>Kind<select name="kind" defaultValue={tour.kind||"TOUR"}><option>TOUR</option><option>CRUISE</option></select></label><label>Price USD<input name="price" type="number" min="0" step="0.01" defaultValue={tour.price||"0"} required/></label><label>Duration<input name="duration" defaultValue={tour.duration||"1 day"} required/></label><label>Days<input name="days" type="number" min="1" defaultValue={tour.durationDays||1} required/></label><label><input name="active" type="checkbox" defaultChecked={tour.isActive!==false}/> Active</label><button className="button button-outline">Save journey</button></form></details>;}

function TouristPanel({ data, user, call, busy }: { data:Payload; user:User; call:(p:string,b:unknown,m?:string)=>Promise<unknown>; busy:boolean }) {
  const [requests,setRequests]=useState<RequestRow[]>([]); const [favorites,setFavorites]=useState<Payload["favorites"]>([]);
  useEffect(()=>{if(!user.emailVerifiedAt)return;void fetch("/api/suggestions").then(r=>r.json()).then(d=>setRequests(d.requests||[]));void fetch("/api/favorites").then(r=>r.json()).then(d=>setFavorites(d.favorites||[]));},[user.emailVerifiedAt]);
  const requestSuggestions=async(f:FormData)=>{const d=await call("/api/suggestions",{city:f.get("city"),language:f.get("language"),startDate:f.get("start"),endDate:f.get("end"),groupSize:Number(f.get("group")),interests:f.get("interests")});if(d&&typeof d==="object"&&"request" in d)setRequests([d.request as RequestRow,...requests]);};
  return <>
    <section className="dashboard-shortcuts" aria-label="Explore Egypt Tour"><Link href="/destinations"><span>01</span><strong>Explore destinations</strong><small>Open illustrated destination brochures</small></Link><Link href="/tours"><span>02</span><strong>Browse journeys</strong><small>Find active agency-listed tours</small></Link><Link href="/guides"><span>03</span><strong>Meet local guides</strong><small>Discover guides by city and language</small></Link></section><section className="panel"><p className="eyebrow">YOUR ACCOUNT</p><h2>Your profile</h2><p>{user.name} · {user.email}</p><Link className="text-link" href="/register/agency">Register a travel agency →</Link></section>
    <section className="panel"><h2>Saved guides</h2>{favorites?.length?favorites.map(f=><p key={f.id}><Link className="text-link" href={`/guides/${f.guide.id}`}>{f.guide.name} · {f.guide.agency.name} →</Link></p>):<p className="form-hint">Save a guide from their profile to keep them here.</p>}</section>
    <Bookings rows={data.bookings||[]} role="tourist" call={call}/>
    <section className="panel"><h2>Find a guide for your dates</h2><form className="inline-form" action={requestSuggestions}><label>Destination<select name="city">{["Cairo & Giza","Luxor","Aswan","Upper Egypt","Nile cruises"].map(c=><option key={c}>{c}</option>)}</select></label><label>Language<select name="language">{["English","Arabic","French","German","Spanish","Italian","Russian"].map(l=><option key={l}>{l}</option>)}</select></label><label>From<input type="date" name="start" required/></label><label>To<input type="date" name="end" required/></label><label>Group size<input type="number" name="group" min="1" defaultValue="1" required/></label><label>Interests<input name="interests" required/></label><button className="button button-dark" disabled={busy}>Suggest guides</button></form>{requests.map((r)=><div className="listing-card" key={r.id}><h3>{r.city} · {r.language} · {formatCairoDate(r.startDate)}–{formatCairoDate(r.endDate)}</h3>{!r.suggestions.length&&<p className="form-hint">No matching guides were available for all requested dates.</p>}{r.suggestions.map((s)=><div className="guide-meta" key={s.id}><div><strong>{s.guide.name}</strong><p>{s.guide.agency.name}</p></div><span>${Number(s.guide.pricePerDay).toFixed(2)}/day</span>{s.booking?<span>Booking {s.booking.status}</span>:<Action onClick={()=>call(`/api/suggestions/${s.id}/choose`,{})}>Choose guide</Action>}</div>)}</div>)}</section>
  </>;
}

function Bookings({ rows, role, call }: { rows: Booking[]; role: "admin" | "agency" | "tourist"; call: (p: string, b: unknown, m?: string) => Promise<unknown> }) {
  return <section className="panel">
    <div className="panel-heading-row"><div><p className="eyebrow">BOOKING MANAGEMENT</p><h2>{role === "agency" ? "Incoming booking requests" : role === "admin" ? "Platform bookings" : "Your bookings"}</h2></div><span className="table-count">{rows.length} {rows.length === 1 ? "record" : "records"}</span></div>
    {!rows.length ? <div className="empty-state empty-state--compact"><p>No booking requests yet.</p>{role === "tourist" && <Link className="text-link" href="/tours">Explore journeys ↗</Link>}</div> : <div className="table-wrap"><table><thead><tr><th>{role === "agency" ? "Traveller" : "Agency"}</th><th>Guide / trip</th><th>Dates</th><th>Estimate</th><th>Status</th><th>Action</th></tr></thead><tbody>{rows.map((booking) => <tr key={booking.id}><td>{role === "agency" ? booking.tourist?.name || "Traveller" : booking.agency.name}</td><td>{booking.guide.name}<br />{booking.tour?.name || "Guide only"}</td><td>{formatCairoDate(booking.startDate)} – {formatCairoDate(booking.endDate)}</td><td>${Number(booking.estimatedPrice).toFixed(2)} USD{booking.finalPrice ? ` · final $${Number(booking.finalPrice).toFixed(2)}` : ""}</td><td><span className={`status-pill status-pill--${booking.status.toLowerCase().replaceAll("_", "-")}`}>{booking.status.replaceAll("_", " ")}</span></td><td>{(role === "agency" || role === "admin") && booking.status === "PENDING_AGENCY" && <BookingDecision booking={booking} call={call} />}{(role === "tourist" || role === "admin") && ["PENDING_AGENCY", "CONFIRMED"].includes(booking.status) && <Action onClick={() => call(`/api/bookings/${booking.id}`, { action: "cancel" }, "PATCH")}>Cancel</Action>}</td></tr>)}</tbody></table></div>}
  </section>;
}

function BookingDecision({ booking, call }: { booking: Booking; call: (p: string, b: unknown, m?: string) => Promise<unknown> }) {
  const [price, setPrice] = useState(Number(booking.estimatedPrice).toFixed(2));
  const [reason, setReason] = useState("");
  return <details className="booking-decision">
    <summary>Review request</summary>
    <form className="booking-decision__form" onSubmit={async (event) => { event.preventDefault(); const finalPrice = Number(price); if (!Number.isFinite(finalPrice) || finalPrice <= 0) return; await call(`/api/bookings/${booking.id}`, { action: "confirm", finalPrice }, "PATCH"); }}>
      <label>Final price (USD)<input type="number" min="0.01" step="0.01" required value={price} onChange={(event) => setPrice(event.target.value)} /></label>
      <button className="button button-dark" type="submit">Confirm booking</button>
    </form>
    <form className="booking-decision__form" onSubmit={async (event) => { event.preventDefault(); if (!reason.trim()) return; await call(`/api/bookings/${booking.id}`, { action: "reject", reason: reason.trim() }, "PATCH"); }}>
      <label>Reason for declining<input value={reason} onChange={(event) => setReason(event.target.value)} placeholder="Share a brief reason" required /></label>
      <button className="button button-outline" type="submit">Decline request</button>
    </form>
  </details>;
}

function Availability({guide,save}:{guide:Guide;save:(b:unknown)=>Promise<unknown>}){const [days,setDays]=useState(guide.workingDays.map(d=>d.weekday));const labels=["Sun","Mon","Tue","Wed","Thu","Fri","Sat"];return <div className="form-hint"><p>Working days · {labels.map((d,i)=><label key={d} style={{marginRight:8}}><input type="checkbox" checked={days.includes(i)} onChange={e=>setDays(e.target.checked?[...days,i]:days.filter(x=>x!==i))}/> {d}</label>)}</p><BlockedDate onSave={async(date,reason)=>{const previous=guide.blockedDates.map(d=>({date:d.date.slice(0,10),reason:d.reason||""}));await save({workingDays:days,blockedDates:[...previous,{date,reason}]});}}/><button className="button button-outline" onClick={()=>save({workingDays:days,blockedDates:guide.blockedDates.map(d=>({date:d.date.slice(0,10),reason:d.reason||""}))})}>Save schedule</button><p>Blocked dates: {guide.blockedDates.map(d=>d.date.slice(0,10)).join(", ")||"none"}</p></div>;}
function BlockedDate({onSave}:{onSave:(date:string,reason:string)=>Promise<void>}){const [date,setDate]=useState("");const [reason,setReason]=useState("");return <span><input type="date" value={date} onChange={e=>setDate(e.target.value)}/> <input placeholder="Reason" value={reason} onChange={e=>setReason(e.target.value)}/> <button className="button button-outline" onClick={()=>{if(date)void onSave(date,reason);}}>Add blocked date</button></span>;}
function Upload({agencyId,guideId,onDone}:{agencyId:string;guideId?:string;onDone:()=>void}){const [file,setFile]=useState<File>();const [message,setMessage]=useState("");return <div className="inline-form"><label>Private PDF/JPG/PNG up to 5 MB<input type="file" accept=".pdf,.jpg,.jpeg,.png" onChange={e=>setFile(e.target.files?.[0])}/></label><button className="button button-outline" onClick={async()=>{if(!file)return;const form=new FormData();form.set("file",file);form.set("agencyId",agencyId);if(guideId){form.set("guideId",guideId);form.set("type","CV");}const response=await fetch("/api/documents",{method:"POST",body:form});const body=await response.json();setMessage(response.ok?"Uploaded privately.":body.error);if(response.ok)onDone();}}>Upload file</button>{message&&<span className="form-hint">{message}</span>}</div>;}
function Metric({label,value}:{label:string;value:string|number}){return <div className="metric"><span>{label}</span><strong>{value}</strong></div>;}
function Action({children,onClick,disabled}:{children:React.ReactNode;onClick:()=>void|Promise<unknown>;disabled?:boolean}){return <button className="button button-outline" disabled={disabled} onClick={onClick}>{children}</button>;}

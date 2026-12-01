"use client";

import { useActionState, useState, type ReactNode } from "react";
import { saveCatalog } from "./actions";

export function CatalogForm({ children }: { children: ReactNode }) {
  const [state, submit, pending] = useActionState(async (_: { error: string }, fd: FormData) =>
    await saveCatalog(fd), { error: "" });
  return <form className="form-card" action={submit}>{children}
    {state.error && <p role="alert">{state.error}</p>}
    <button className="button button-dark" disabled={pending}>{pending ? "Saving…" : "Save changes"}</button>
  </form>;
}

type Stop = { title: string; description: string; dayNumber: number; startTime?: string | null };
type Variant = { isExtra: boolean; label: string; isPrivate: boolean; price: string | null; currency: string | null; priceBasis: string | null };

export function TourRows({ initialStops, initialVariants }: { initialStops: Stop[]; initialVariants: Variant[] }) {
  const [stops, setStops] = useState(initialStops);
  const [variants, setVariants] = useState(initialVariants);
  function stop(i: number, change: Partial<Stop>) { setStops(stops.map((s, n) => i === n ? { ...s, ...change } : s)); }
  function variant(i: number, change: Partial<Variant>) { setVariants(variants.map((v, n) => i === n ? { ...v, ...change } : v)); }
  return <>
    <fieldset><legend>Itinerary</legend>
    <input type="hidden" name="stops" value={JSON.stringify(stops)} />
    {stops.map((s, i) => <fieldset key={i}><legend>Stop {i + 1}</legend>
      <label>Day<input type="number" min="1" value={s.dayNumber} onChange={e => stop(i, { dayNumber: Number(e.target.value) })}/></label>
      <label>Stop title<input value={s.title} onChange={e => stop(i, { title: e.target.value })}/></label>
      <label>Description<textarea value={s.description} onChange={e => stop(i, { description: e.target.value })}/></label>
      <label>Start time<input value={s.startTime ?? ""} onChange={e => stop(i, { startTime: e.target.value || null })}/></label>
      <button type="button" onClick={() => setStops(stops.filter((_, n) => n !== i))}>Remove stop</button>
    </fieldset>)}
    <button type="button" onClick={() => setStops([...stops, { dayNumber: 1, title: "", description: "" }])}>Add stop</button></fieldset>
    <fieldset><legend>Tour options</legend>
    <input type="hidden" name="variants" value={JSON.stringify(variants)} />
    {variants.map((v, i) => <fieldset key={i}><legend>Option {i + 1}</legend>
      <label>Item type<select value={v.isExtra ? "Extra" : "Variant"} onChange={e => variant(i,{isExtra:e.target.value === "Extra"})}><option>Variant</option><option>Extra</option></select></label>
      <label>Option name<input value={v.label} onChange={e => variant(i, { label: e.target.value })}/></label>
      <label>Access<select value={v.isPrivate ? "Private" : "Shared"} onChange={e => variant(i, { isPrivate: e.target.value === "Private" })}><option>Private</option><option>Shared</option></select></label>
      <label>Selling price<input type="number" min="0" step=".01" value={v.price ?? ""} onChange={e => variant(i, { price: e.target.value || null })}/></label>
      <label>Currency<input maxLength={3} value={v.currency ?? ""} onChange={e => variant(i, { currency: e.target.value.toUpperCase() || null })}/></label>
      <label>Price basis<select value={v.priceBasis ?? ""} onChange={e => variant(i, { priceBasis: e.target.value || null })}><option value="">Select basis</option><option>PER_GROUP</option><option>PER_PERSON</option></select></label>
      <button type="button" onClick={() => setVariants(variants.filter((_, n) => n !== i))}>Remove option</button>
    </fieldset>)}
    <button type="button" onClick={() => setVariants([...variants, { isExtra: false, label: "", isPrivate: false, price: null, currency: null, priceBasis: null }])}>Add option</button></fieldset>
  </>;
}

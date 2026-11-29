"use client";
import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
type Day = { day: number; city: string; stops: string[]; notes: string };
export function CustomTripForm() {
  const [days, setDays] = useState<Day[]>([{ day: 1, city: "Cairo", stops: ["Egyptian Museum", "Giza Pyramids"], notes: "" }]);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const router = useRouter();
  function update(index: number, patch: Partial<Day>) { setDays((items) => items.map((item, i) => i === index ? { ...item, ...patch } : item)); }
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setError(""); setBusy(true);
    const form = new FormData(event.currentTarget);
    const startDate = String(form.get("startDate") || "");
    const endDate = String(form.get("endDate") || "");
    try {
      const response = await fetch("/api/custom-trips", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({
        title: form.get("title"), startDate, endDate, groupSize: form.get("groupSize"), budget: form.get("budget") || null, preferences: form.get("preferences"),
        itinerary: days.map((day) => ({ day: day.day, city: day.city, stops: day.stops.filter(Boolean), notes: day.notes })),
      }) });
      const data = await response.json();
      if (!response.ok) { setError(data.error || "Could not submit your trip."); return; }
      router.push("/custom-trips"); router.refresh();
    } catch { setError("Could not reach the server. Please try again."); }
    finally { setBusy(false); }
  }
  return <form className="form-card custom-trip-form" onSubmit={submit}>
    <label>Trip name<input name="title" placeholder="My Egypt adventure" required minLength={3} /></label>
    <div className="form-grid"><label>Start date<input type="date" name="startDate" required /></label><label>End date<input type="date" name="endDate" required /></label></div>
    <div className="form-grid"><label>Travellers<input type="number" name="groupSize" min="1" max="100" defaultValue="2" required /></label><label>Budget in USD (optional)<input type="number" name="budget" min="0" step="0.01" placeholder="e.g. 800" /></label></div>
    <div className="custom-trip-days"><div className="section-heading"><h2>Your itinerary</h2><button type="button" className="button button-outline" onClick={() => setDays((items) => [...items, { day: items.length + 1, city: "Luxor", stops: [""], notes: "" }])}>+ Add day</button></div>
      {days.map((day, index) => <section className="form-card custom-trip-day" key={day.day}><h3>Day {day.day}</h3><label>City / destination<input value={day.city} onChange={(e) => update(index, { city: e.target.value })} required /></label><label>Places to visit (one per line)<textarea rows={3} value={day.stops.join("\n")} onChange={(e) => update(index, { stops: e.target.value.split("\n") })} required /></label><label>Notes for this day<textarea rows={2} value={day.notes} onChange={(e) => update(index, { notes: e.target.value })} /></label>{days.length > 1 && <button type="button" className="text-link" onClick={() => setDays((items) => items.filter((_, i) => i !== index).map((d, i) => ({ ...d, day: i + 1 })))}>Remove day</button>}</section>)}
    </div>
    <label>Preferences and special requests<textarea name="preferences" rows={4} placeholder="Private transport, hotel preferences, accessibility needs…" /></label>
    {error && <p className="form-error" role="alert">{error}</p>}
    <button className="button button-dark full-button" disabled={busy}>{busy ? "Submitting…" : "Submit custom trip request ↗"}</button>
  </form>;
}

"use client";
import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
type Trip = { id: string; title: string; startDate: string; endDate: string; groupSize: number; budget: string | null; itinerary: { day: number; city: string; stops: string[]; notes?: string }[]; preferences: string | null; status: string; quotedPrice: string | null; commissionRate: string | null; platformCommission: string | null; quoteMessage: string | null; tourist: { id: string; name: string }; agency: { id: string; name: string } | null };
export function CustomTripInbox({ trips, agencyId, currentUserId }: { trips: Trip[]; agencyId?: string; currentUserId: string }) {
  const [busy, setBusy] = useState("");
  const [message, setMessage] = useState("");
  const router = useRouter();
  async function act(id: string, body: object) {
    setBusy(id); setMessage("");
    try {
      const response = await fetch("/api/custom-trips/" + id, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      const data = await response.json();
      if (!response.ok) { setMessage(data.error || "Action failed."); return; }
      setMessage("Request updated."); router.refresh();
    } catch { setMessage("Could not reach the server."); }
    finally { setBusy(""); }
  }
  function quote(event: FormEvent<HTMLFormElement>, id: string) {
    event.preventDefault(); const form = new FormData(event.currentTarget);
    void act(id, { action: "offer", agencyId, price: form.get("price"), message: form.get("message") });
  }
  return <div className="custom-trip-inbox">{message && <p className="message" role="status">{message}</p>}
    {!trips.length && <p className="empty">No custom trip requests yet.</p>}
    {trips.map((trip) => <article className="form-card custom-trip-card" key={trip.id}>
      <div className="section-heading"><div><p className="eyebrow">{trip.status.replaceAll("_", " ")}</p><h2>{trip.title}</h2></div><strong>{trip.groupSize} travellers</strong></div>
      <p>{new Date(trip.startDate).toLocaleDateString()} – {new Date(trip.endDate).toLocaleDateString()} · Requested by {trip.tourist.name}</p>
      {trip.budget && <p>Budget: {'$'}{trip.budget} USD</p>}
      {agencyId && trip.agency?.id === agencyId && trip.quotedPrice && trip.commissionRate !== null && trip.platformCommission !== null && <p className="commission-note">Commission estimate: {Number(trip.platformCommission).toFixed(2)} USD ({Number(trip.commissionRate).toFixed(2)}%) · Estimated provider net: {(Number(trip.quotedPrice) - Number(trip.platformCommission)).toFixed(2)} USD. This is a quote estimate only; no payment or payout has been processed.</p>}
      <ol>{trip.itinerary.map((day) => <li key={day.day}><strong>Day {day.day} · {day.city}</strong>: {day.stops.join(", ")}{day.notes ? " — " + day.notes : ""}</li>)}</ol>
      {trip.preferences && <p><strong>Preferences:</strong> {trip.preferences}</p>}
      {agencyId && trip.tourist.id !== currentUserId && (trip.status === "OPEN" || trip.agency?.id === agencyId) && <form onSubmit={(e) => quote(e, trip.id)} className="custom-trip-quote"><label>Your total quote (USD)<input name="price" type="number" min="1" step="0.01" required defaultValue={trip.quotedPrice || ""} /></label><label>Offer details<textarea name="message" minLength={10} maxLength={3000} required defaultValue={trip.quoteMessage || ""} /></label><button className="button button-dark" disabled={busy === trip.id}>{busy === trip.id ? "Sending…" : "Send / update quote"}</button></form>}
      {trip.tourist.id === currentUserId && trip.status === "QUOTED" && <div><h3>Offer: {'$'}{trip.quotedPrice} USD</h3><p>{trip.quoteMessage}</p><button className="button button-dark" disabled={busy === trip.id} onClick={() => void act(trip.id, { action: "accept" })}>Accept offer</button><button className="button button-outline" disabled={busy === trip.id} onClick={() => void act(trip.id, { action: "reject" })}>Decline</button></div>}
    </article>)}
  </div>;
}

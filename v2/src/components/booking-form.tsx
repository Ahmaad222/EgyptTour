"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";

type TourOption = { id: string; name: string; perPerson: boolean; price: string };

export function BookingForm({ guideId, tours, defaultTourId, guideDailyRate }: { guideId: string; tours: TourOption[]; defaultTourId?: string; guideDailyRate: string }) {
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [selectedTourId, setSelectedTourId] = useState(defaultTourId ?? "");
  const router = useRouter();
  const selectedTour = tours.find((tour) => tour.id === selectedTourId);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");
    setError("");
    const form = new FormData(event.currentTarget);
    setBusy(true);
    try {
      const response = await fetch("/api/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...Object.fromEntries(form), guideId, groupSize: Number(form.get("groupSize")) }),
      });
      const result = await response.json();
      if (!response.ok) {
        setError(result.error || "Your request could not be sent. Please try again.");
        return;
      }
      setMessage(`Request sent. Estimated total: $${Number(result.booking.estimatedPrice).toFixed(2)} USD.`);
      router.refresh();
    } catch {
      setError("The request could not reach the server. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return <>
    <div className="booking-cost-lines" aria-label="Booking price details">
      <div><span>Guide fee</span><strong>${guideDailyRate} <small>USD / day</small></strong></div>
      <div><span>Journey fee</span><strong>{selectedTour ? `$${selectedTour.price} USD / ${selectedTour.perPerson ? "person" : "group"}` : "Optional"}</strong></div>
      <p>The guide fee covers each requested day.</p>
    </div>
    <form className="form-card" onSubmit={submit}>
      <label>Start date<input type="date" name="startDate" required /></label>
      <label>End date<input type="date" name="endDate" required /></label>
      <label>Group size<input type="number" name="groupSize" min="1" defaultValue="1" required /></label>
      <label>Optional journey<select name="tourId" value={selectedTourId} onChange={(event) => setSelectedTourId(event.target.value)}><option value="">Book guide only</option>{tours.map((tour) => <option key={tour.id} value={tour.id}>{tour.name} · ${tour.price} / {tour.perPerson ? "person" : "group"}</option>)}</select></label>
      <label>Notes<textarea name="note" rows={3} placeholder="Share the places or details you have in mind." /></label>
      {error && <p className="form-error" role="alert">{error}</p>}
      {message && <p className="message" role="status" aria-live="polite">{message}</p>}
      <button className="button button-dark" type="submit" disabled={busy}>{busy ? "Sending request…" : "Send booking request"}<span aria-hidden="true">↗</span></button>
    </form>
  </>;
}

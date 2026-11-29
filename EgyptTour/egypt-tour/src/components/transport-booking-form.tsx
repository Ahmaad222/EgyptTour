"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";

export function TransportBookingForm({ offeringId, maxPassengers, maxLuggage }: { offeringId: string; maxPassengers: number; maxLuggage: number }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [estimate, setEstimate] = useState("");
  const router = useRouter();

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setMessage("");
    setEstimate("");
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    const startAt = String(form.get("startAt") || "");
    const endAt = String(form.get("endAt") || "");
    try {
      const response = await fetch("/api/transport-bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          offeringId,
          startAt: new Date(startAt).toISOString(),
          endAt: new Date(endAt).toISOString(),
          pickupAddress: form.get("pickupAddress"),
          dropoffAddress: form.get("dropoffAddress"),
          passengerCount: Number(form.get("passengerCount")),
          luggageCount: Number(form.get("luggageCount")),
          flightNumber: form.get("flightNumber") || undefined,
          flightArrivalAt: form.get("flightArrivalAt") ? new Date(String(form.get("flightArrivalAt"))).toISOString() : undefined,
          note: form.get("note") || undefined,
        }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not send your transport request.");
      setEstimate(Number(result.booking.estimatedPrice).toFixed(2));
      setMessage("Your private transport request has been sent. The provider will review the details.");
      formElement.reset();
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "The request could not reach the server.");
    } finally {
      setBusy(false);
    }
  }

  return <form className="form-card transport-booking-form" onSubmit={submit}>
    <div className="cms-form-grid">
      <label>Pickup date & time<input name="startAt" type="datetime-local" required/></label>
      <label>Expected end date & time<input name="endAt" type="datetime-local" required/></label>
      <label>Pickup address<input name="pickupAddress" required minLength={3} placeholder="Airport terminal, hotel name…"/></label>
      <label>Drop-off address<input name="dropoffAddress" required minLength={3} placeholder="Hotel, destination…"/></label>
      <label>Passengers<input name="passengerCount" type="number" min="1" max={maxPassengers} defaultValue="1" required/></label>
      <label>Large bags<input name="luggageCount" type="number" min="0" max={maxLuggage} defaultValue="1" required/></label>
      <label>Flight number (if airport pickup)<input name="flightNumber" placeholder="e.g. MS 985"/></label>
      <label>Flight arrival date & time (optional)<input name="flightArrivalAt" type="datetime-local"/></label>
    </div>
    <label>Additional details<textarea name="note" rows={3} maxLength={2000} placeholder="Child seat, meeting instructions, accessibility requirements…"/></label>
    {error && <p className="form-error" role="alert">{error}</p>}
    {message && <div className="form-success" role="status"><strong>{message}</strong>{estimate && <span>Estimated total: ${estimate} USD</span>}</div>}
    <button className="button button-dark full-button" disabled={busy}>{busy ? "Sending request…" : "Request this private ride"} <span aria-hidden="true">↗</span></button>
    <p className="form-hint">This is a booking request, not a confirmed ride. No payment is collected yet. Your provider will review the request and respond.</p>
  </form>;
}

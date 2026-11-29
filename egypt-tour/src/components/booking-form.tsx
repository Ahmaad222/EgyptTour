"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { t, type Locale } from "@/lib/i18n";

type TourOption = { id: string; name: string; price: string };

export function BookingForm({ guideId, tours, defaultTourId, guideDailyRate, locale = "en" }: { guideId: string; tours: TourOption[]; defaultTourId?: string; guideDailyRate: string; locale?: Locale }) {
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
        setError(result.error || t(locale, "booking.requestError"));
        return;
      }
      setMessage(`${t(locale, "booking.requestSent")} $${Number(result.booking.estimatedPrice).toFixed(2)} USD.`);
      router.refresh();
    } catch {
      setError(t(locale, "booking.serverError"));
    } finally {
      setBusy(false);
    }
  }

  return <>
    <div className="booking-cost-lines" aria-label={locale === "ar" ? "تفاصيل تكلفة الحجز" : "Booking price details"}>
      <div><span>{t(locale, "booking.guideFee")}</span><strong>${guideDailyRate} <small>{t(locale, "common.usdPerDay")}</small></strong></div>
      <div><span>{t(locale, "booking.journeyFee")}</span><strong>{selectedTour ? `$${selectedTour.price} USD` : t(locale, "booking.optional")}</strong></div>
      <p>{t(locale, "booking.priceExplanation")}</p>
    </div>
    <form className="form-card" onSubmit={submit}>
      <label>{t(locale, "booking.startDate")}<input type="date" name="startDate" required /></label>
      <label>{t(locale, "booking.endDate")}<input type="date" name="endDate" required /></label>
      <label>{t(locale, "booking.groupSize")}<input type="number" name="groupSize" min="1" defaultValue="1" required /></label>
      <label>{t(locale, "booking.optionalJourney")}<select name="tourId" value={selectedTourId} onChange={(event) => setSelectedTourId(event.target.value)}><option value="">{t(locale, "booking.guideOnly")}</option>{tours.map((tour) => <option key={tour.id} value={tour.id}>{tour.name} · ${tour.price}</option>)}</select></label>
      <label>{t(locale, "booking.notes")}<textarea name="note" rows={3} placeholder={t(locale, "booking.notesPlaceholder")} /></label>
      {error && <p className="form-error" role="alert">{error}</p>}
      {message && <p className="message" role="status" aria-live="polite">{message}</p>}
      <button className="button button-dark" type="submit" disabled={busy}>{busy ? t(locale, "booking.sending") : t(locale, "booking.send")}<span aria-hidden="true">↗</span></button>
    </form>
  </>;
}

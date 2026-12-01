"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";

type GuideChoice = { id: string; name: string; languages: string[]; pricePerDay: string; yearsExperience: number };
type QuickBookingPanelProps = {
  tourId: string;
  tourName: string;
  price: string;
  currency: string;
  pricingModel: string;
  durationDays: number;
  cancellationPolicy?: string | null;
  included: string[];
  pickupInfo?: string | null;
  guides: GuideChoice[];
};

function addDays(date: string, count: number) {
  const value = new Date(`${date}T12:00:00`);
  value.setDate(value.getDate() + Math.max(0, count - 1));
  return `${value.getFullYear()}-${String(value.getMonth()+1).padStart(2,"0")}-${String(value.getDate()).padStart(2,"0")}`;
}

export function QuickBookingPanel(props: QuickBookingPanelProps) {
  const router = useRouter();
  const [startDate, setStartDate] = useState("");
  const [startTime, setStartTime] = useState("09:00");
  const [groupSize, setGroupSize] = useState(2);
  const languages = useMemo(() => [...new Set(props.guides.flatMap((guide) => guide.languages))].sort(), [props.guides]);
  const [language, setLanguage] = useState(languages[0] ?? "");
  const filteredGuides = props.guides.filter((guide) => !language || guide.languages.includes(language));
  const [guideId, setGuideId] = useState(props.guides[0]?.id ?? "");
  const selectedGuide = filteredGuides.find((guide) => guide.id === guideId) ?? filteredGuides[0];
  const days = Math.max(1, props.durationDays || 1);
  const endDate = startDate ? addDays(startDate, days) : "";
  const tourPrice = Number(props.price) * (props.pricingModel === "PER_PERSON" ? groupSize : 1);
  const guidePrice = selectedGuide ? Number(selectedGuide.pricePerDay) * days : 0;
  const total = tourPrice + guidePrice;

  function continueBooking() {
    if (!startDate || !selectedGuide) return;
    const params = new URLSearchParams({
      tourId: props.tourId,
      startDate,
      endDate,
      groupSize: String(groupSize),
      startTime,
    });
    router.push(`/guides/${selectedGuide.id}?${params.toString()}#request-booking`);
  }

  return <section className="quick-booking-panel" id="quick-booking" aria-labelledby="quick-booking-title">
    <p className="eyebrow">BOOK YOUR EXPERIENCE</p>
    <div className="quick-booking-steps" aria-label="Booking steps"><span className="is-current">1 · Availability</span><span>2 · Details & extras</span><span>3 · Payment after confirmation</span></div>
    <h2 id="quick-booking-title">From <strong>{Number(props.price).toFixed(2)} {props.currency}</strong> <small>{props.pricingModel === "PER_PERSON" ? "per person" : "per group"}</small></h2>
    <p className="quick-booking-panel__sub">{props.tourName}. Choose your date, preferred start time and group size to see an estimated total.</p>
    <div className="quick-booking-panel__fields">
      <label>Travel date<input type="date" value={startDate} onChange={(event) => setStartDate(event.target.value)} required /></label>
      <label>Starting time<input type="time" value={startTime} onChange={(event) => setStartTime(event.target.value)} /></label>
      <label>Travellers<select value={groupSize} onChange={(event) => setGroupSize(Number(event.target.value))}>{Array.from({length: 12},(_,i)=>i+1).map((n)=><option key={n} value={n}>{n} {n===1?"adult":"adults"}</option>)}</select></label>
      {languages.length > 0 && <label>Guide language<select value={language} onChange={(event) => {setLanguage(event.target.value);setGuideId("");}}>{languages.map((item)=><option key={item} value={item}>{item}</option>)}</select></label>}
      <label>Local guide<select value={selectedGuide?.id ?? ""} onChange={(event)=>setGuideId(event.target.value)} disabled={!filteredGuides.length}>{filteredGuides.map((guide)=><option key={guide.id} value={guide.id}>{guide.name} · {guide.languages.slice(0,2).join(", ")}</option>)}</select></label>
    </div>
    <div className="quick-booking-panel__summary">
      <div><span>Journey</span><strong>{tourPrice.toFixed(2)} {props.currency}</strong></div>
      <div><span>Guide · {days} {days===1?"day":"days"}</span><strong>{guidePrice.toFixed(2)} {props.currency}</strong></div>
      <div className="quick-booking-panel__total"><span>Estimated total</span><strong>{total.toFixed(2)} {props.currency}</strong></div>
    </div>
    {!selectedGuide && <p className="form-error">No approved guide is currently available in this language.</p>}
    <button type="button" className="button button-dark quick-booking-panel__continue" disabled={!startDate || !selectedGuide} onClick={continueBooking}>Continue to booking <span aria-hidden="true">↗</span></button>
    <div className="quick-booking-panel__trust">
      <p><span aria-hidden="true">✓</span> No payment when you send a request</p>
      <p><span aria-hidden="true">✓</span> Pay securely after agency confirmation</p>
      <p><span aria-hidden="true">✓</span> Airport and hotel transfers are optional extras</p>
    </div>
    {props.pickupInfo && <div className="quick-booking-panel__policy"><strong>Pickup information</strong><p>{props.pickupInfo}</p></div>}
    {props.included.length > 0 && <div className="quick-booking-panel__policy"><strong>Included in this journey</strong><p>{props.included.slice(0,4).join(" · ")}</p></div>}
    {props.cancellationPolicy && <div className="quick-booking-panel__policy"><strong>Cancellation policy</strong><p>{props.cancellationPolicy}</p></div>}
    {!props.cancellationPolicy && <p className="quick-booking-panel__policy">Cancellation terms are confirmed by the agency before payment.</p>}
    <div className="quick-payment-methods"><span>Payment options after confirmation</span><div><b>VISA</b><b>mastercard</b><b>AMEX</b><b>PayPal</b></div><small>Card and PayPal checkout require the merchant credentials to be configured.</small></div>
  </section>;
}

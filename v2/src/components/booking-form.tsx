"use client";

import { useMemo, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";

type TourOption = { id: string; name: string; perPerson: boolean; price: string };
type TransportOption = {
  id: string; title: string; serviceType: string; mode: string; price: string; currency: string;
  pricingModel: string; maxPassengers: number; maxLuggage: number;
  vehicle: { make: string; model: string; type: string; passengerCapacity: number; luggageCapacity: number };
  driverProfile?: { name: string } | null; guideProfile?: { name: string } | null;
};
type LocationChoice = "AIRPORT" | "HOTEL" | "CUSTOM" | "EGYPTTOUR_SELECTS";
type ModeChoice = "DRIVER_ONLY" | "DRIVER_AND_GUIDE" | "GUIDE_AS_DRIVER";
type AddOnDraft = {
  key: string; title: string; serviceType: string; enabled: boolean; mode: ModeChoice; offeringId: string;
  pickupSelection: LocationChoice; pickupAddress: string; dropoffSelection: LocationChoice; dropoffAddress: string;
  serviceDate: string; serviceTime: string; flightNumber: string; flightArrivalAt: string;
  passengerCount: number; luggageCount: number; durationHours: number;
};

const modeLabels: Record<ModeChoice, string> = {
  DRIVER_ONLY: "Driver only",
  DRIVER_AND_GUIDE: "Driver + guide",
  GUIDE_AS_DRIVER: "Guide who drives their own car",
};
const locationLabels: Record<LocationChoice, string> = {
  AIRPORT: "Airport",
  HOTEL: "Hotel",
  CUSTOM: "Other address",
  EGYPTTOUR_SELECTS: "Let EgyptTour choose for me",
};
const initialAddOns: AddOnDraft[] = [
  { key: "airport-arrival", title: "Airport arrival pickup", serviceType: "AIRPORT_TRANSFER", enabled: false, mode: "DRIVER_ONLY", offeringId: "", pickupSelection: "AIRPORT", pickupAddress: "", dropoffSelection: "HOTEL", dropoffAddress: "", serviceDate: "", serviceTime: "", flightNumber: "", flightArrivalAt: "", passengerCount: 1, luggageCount: 1, durationHours: 1 },
  { key: "airport-departure", title: "Hotel to airport departure", serviceType: "AIRPORT_TRANSFER", enabled: false, mode: "DRIVER_ONLY", offeringId: "", pickupSelection: "HOTEL", pickupAddress: "", dropoffSelection: "AIRPORT", dropoffAddress: "", serviceDate: "", serviceTime: "", flightNumber: "", flightArrivalAt: "", passengerCount: 1, luggageCount: 1, durationHours: 1 },
  { key: "hotel-transfer", title: "Hotel and sightseeing transfers", serviceType: "HOTEL_TRANSFER", enabled: false, mode: "DRIVER_ONLY", offeringId: "", pickupSelection: "HOTEL", pickupAddress: "", dropoffSelection: "CUSTOM", dropoffAddress: "", serviceDate: "", serviceTime: "", flightNumber: "", flightArrivalAt: "", passengerCount: 1, luggageCount: 0, durationHours: 1 },
];

export function BookingForm({ guideId, tours, defaultTourId, defaultStartDate, defaultEndDate, defaultStartTime, defaultGroupSize = 1, guideDailyRate, transportOffers = [] }: {
  guideId: string; tours: TourOption[]; defaultTourId?: string; defaultStartDate?: string; defaultEndDate?: string; defaultStartTime?: string; defaultGroupSize?: number; guideDailyRate: string; transportOffers?: TransportOption[];
}) {
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [selectedTourId, setSelectedTourId] = useState(defaultTourId ?? "");
  const [addOns, setAddOns] = useState<AddOnDraft[]>(() => initialAddOns.map((item) => ({ ...item, passengerCount: defaultGroupSize })));
  const router = useRouter();
  const selectedTour = tours.find((tour) => tour.id === selectedTourId);
  const activeAddOns = addOns.filter((item) => item.enabled);
  const addOnEstimate = useMemo(() => activeAddOns.reduce((sum, item) => {
    const candidates = transportOffers.filter((offer) => offer.serviceType === item.serviceType && offer.mode === item.mode && offer.maxPassengers >= item.passengerCount && offer.maxLuggage >= item.luggageCount);
    const offer = candidates.find((candidate) => candidate.id === item.offeringId) ?? candidates[0];
    if (!offer) return sum;
    const quantity = offer.pricingModel === "PER_HOUR" ? item.durationHours : 1;
    return sum + Number(offer.price) * quantity;
  }, 0), [activeAddOns, transportOffers]);
  const availableOfferCount = activeAddOns.filter((item) => transportOffers.some((offer) => offer.serviceType === item.serviceType && offer.mode === item.mode && offer.maxPassengers >= item.passengerCount && offer.maxLuggage >= item.luggageCount && (!item.offeringId || offer.id === item.offeringId))).length;

  function updateAddOn(key: string, change: Partial<AddOnDraft>) {
    setAddOns((current) => current.map((item) => item.key === key ? { ...item, ...change } : item));
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");
    setError("");
    const form = new FormData(event.currentTarget);
    const groupSize = Number(form.get("groupSize"));
    if (activeAddOns.length && availableOfferCount !== activeAddOns.length) {
      setError("One or more selected transfer services have no approved provider for this mode. Choose another mode or remove that add-on.");
      return;
    }
    setBusy(true);
    try {
      const requestedAddOns = activeAddOns.map((item) => ({
        serviceType: item.serviceType, mode: item.mode, offeringId: item.offeringId || undefined,
        pickupSelection: item.pickupSelection, pickupAddress: item.pickupAddress,
        dropoffSelection: item.dropoffSelection, dropoffAddress: item.dropoffAddress,
        serviceDate: item.serviceDate || String(form.get(item.key === "airport-departure" ? "endDate" : "startDate")),
        serviceTime: item.serviceTime || undefined,
        flightNumber: item.flightNumber || undefined,
        flightArrivalAt: item.flightArrivalAt ? new Date(item.flightArrivalAt).toISOString() : undefined,
        passengerCount: item.passengerCount || groupSize, luggageCount: item.luggageCount,
        durationHours: item.durationHours,
      }));
      const response = await fetch("/api/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...Object.fromEntries(form), guideId, groupSize, addOns: requestedAddOns }),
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
      {activeAddOns.map((item) => {
        const options = transportOffers.filter((offer) => offer.serviceType === item.serviceType && offer.mode === item.mode && offer.maxPassengers >= item.passengerCount && offer.maxLuggage >= item.luggageCount);
        const selected = options.find((offer) => offer.id === item.offeringId) ?? options[0];
        return <div key={item.key}><span>{item.title}</span><strong>{selected ? `from $${Number(selected.price).toFixed(2)} USD` : "Unavailable"}</strong></div>;
      })}
      {activeAddOns.length > 0 && <div><span>Estimated transfer add-ons</span><strong>${addOnEstimate.toFixed(2)} USD</strong></div>}
      <p>Final prices and availability are confirmed by the agency. No payment is taken when you send this request.</p>
    </div>
    <form className="form-card booking-request-form" onSubmit={submit}>
      <p className="booking-step-caption">Step 2 of 3 · Confirm your details and optional transfer add-ons. Your contact email comes from your verified EgyptTour account. Payment is requested only after the agency confirms availability and the final price.</p>
      <label>Start date<input type="date" name="startDate" defaultValue={defaultStartDate} required /></label>
      <label>End date<input type="date" name="endDate" defaultValue={defaultEndDate} min={defaultStartDate} required /></label>
      <label>Preferred starting time<input type="time" name="startTime" defaultValue={defaultStartTime || "09:00"} /></label>
      <label>Group size<input type="number" name="groupSize" min="1" defaultValue={defaultGroupSize} required onChange={(event) => setAddOns((items) => items.map((item) => ({ ...item, passengerCount: Number(event.target.value) || 1 })))}/></label>
      <label>Optional journey<select name="tourId" value={selectedTourId} onChange={(event) => setSelectedTourId(event.target.value)}><option value="">Book guide only</option>{tours.map((tour) => <option key={tour.id} value={tour.id}>{tour.name} · ${tour.price} / {tour.perPerson ? "person" : "group"}</option>)}</select></label>

      <section className="booking-addons" aria-labelledby="booking-addons-title">
        <p className="eyebrow">OPTIONAL EXTRAS</p>
        <h3 id="booking-addons-title">Add airport or hotel transfers</h3>
        <p className="form-hint">Keep the tour as it is, or add one or more transfers. Each transfer is optional and is reviewed with your booking.</p>
        {addOns.map((item) => {
          const options = transportOffers.filter((offer) => offer.serviceType === item.serviceType && offer.mode === item.mode && offer.maxPassengers >= item.passengerCount && offer.maxLuggage >= item.luggageCount);
          const selected = options.find((offer) => offer.id === item.offeringId);
          return <fieldset className="booking-addon-card" key={item.key}>
            <legend><label className="booking-addon-toggle"><input type="checkbox" checked={item.enabled} disabled={!transportOffers.some((offer) => offer.serviceType === item.serviceType)} onChange={(event) => updateAddOn(item.key, { enabled: event.target.checked })}/><span>{item.title}</span></label></legend>
            {!transportOffers.some((offer) => offer.serviceType === item.serviceType) && <p className="form-hint">This transfer type is not currently offered by this agency.</p>}
            {item.enabled && <>
              <label>Who would you like?
                <select value={item.mode} onChange={(event) => updateAddOn(item.key, { mode: event.target.value as ModeChoice, offeringId: "" })}>
                  {(Object.keys(modeLabels) as ModeChoice[]).map((mode) => <option key={mode} value={mode} disabled={!transportOffers.some((offer) => offer.serviceType === item.serviceType && offer.mode === mode && offer.maxPassengers >= item.passengerCount && offer.maxLuggage >= item.luggageCount)}>{modeLabels[mode]}</option>)}
                </select>
              </label>
              <label>Provider and vehicle
                <select value={item.offeringId} onChange={(event) => updateAddOn(item.key, { offeringId: event.target.value })}>
                  <option value="">Let EgyptTour match the best approved offer</option>
                  {options.map((offer) => <option key={offer.id} value={offer.id}>{offer.title} · {offer.vehicle.make} {offer.vehicle.model} · ${Number(offer.price).toFixed(2)} / {offer.pricingModel.toLowerCase().replace("per_", "")}</option>)}
                </select>
              </label>
              {options.length === 0 ? <p className="form-error">No approved {modeLabels[item.mode].toLowerCase()} offer is currently available for this transfer in this destination.</p> : selected && <p className="form-hint">Vehicle capacity: {selected.vehicle.passengerCapacity} passengers · {selected.vehicle.luggageCapacity} bags. Provider: {selected.driverProfile?.name ?? selected.guideProfile?.name ?? "Approved partner"}.</p>}
              <div className="booking-addon-grid">
                <label>Pickup location
                  <select value={item.pickupSelection} onChange={(event) => updateAddOn(item.key, { pickupSelection: event.target.value as LocationChoice, pickupAddress: "" })}>
                    {(Object.keys(locationLabels) as LocationChoice[]).map((choice) => <option key={choice} value={choice}>{locationLabels[choice]}</option>)}
                  </select>
                </label>
                {item.pickupSelection !== "EGYPTTOUR_SELECTS" && <label>{item.pickupSelection === "AIRPORT" ? "Airport / terminal" : item.pickupSelection === "HOTEL" ? "Hotel name and address" : "Pickup address"}<input value={item.pickupAddress} onChange={(event) => updateAddOn(item.key, { pickupAddress: event.target.value })} placeholder={item.pickupSelection === "AIRPORT" ? "Airport and terminal" : "Enter the full location"} required/></label>}
                <label>Drop-off location
                  <select value={item.dropoffSelection} onChange={(event) => updateAddOn(item.key, { dropoffSelection: event.target.value as LocationChoice, dropoffAddress: "" })}>
                    {(Object.keys(locationLabels) as LocationChoice[]).map((choice) => <option key={choice} value={choice}>{locationLabels[choice]}</option>)}
                  </select>
                </label>
                {item.dropoffSelection !== "EGYPTTOUR_SELECTS" && <label>{item.dropoffSelection === "AIRPORT" ? "Airport / terminal" : item.dropoffSelection === "HOTEL" ? "Hotel name and address" : "Drop-off address"}<input value={item.dropoffAddress} onChange={(event) => updateAddOn(item.key, { dropoffAddress: event.target.value })} placeholder={item.dropoffSelection === "AIRPORT" ? "Airport and terminal" : "Enter the full location"} required/></label>}
                <label>Transfer date<input type="date" value={item.serviceDate} onChange={(event) => updateAddOn(item.key, { serviceDate: event.target.value })}/></label>
                <label>Preferred time<input type="time" value={item.serviceTime} onChange={(event) => updateAddOn(item.key, { serviceTime: event.target.value })}/></label>
                <label>Passengers<input type="number" min="1" max="100" value={item.passengerCount} onChange={(event) => updateAddOn(item.key, { passengerCount: Number(event.target.value) || 1 })}/></label>
                <label>Luggage pieces<input type="number" min="0" max="100" value={item.luggageCount} onChange={(event) => updateAddOn(item.key, { luggageCount: Number(event.target.value) || 0 })}/></label>
                {item.serviceType === "AIRPORT_TRANSFER" && <label>Flight number<input value={item.flightNumber} onChange={(event) => updateAddOn(item.key, { flightNumber: event.target.value })} placeholder="e.g. MS 985"/></label>}
                {item.key === "airport-arrival" && <label>Flight arrival time (optional)<input type="datetime-local" value={item.flightArrivalAt} onChange={(event) => updateAddOn(item.key, { flightArrivalAt: event.target.value })}/></label>}
                {selected?.pricingModel === "PER_HOUR" && <label>Estimated hours<input type="number" min="1" max="24" value={item.durationHours} onChange={(event) => updateAddOn(item.key, { durationHours: Number(event.target.value) || 1 })}/></label>}
              </div>
              <p className="form-hint">If you choose “Let EgyptTour choose for me”, the agency will confirm the exact pickup or drop-off point before the trip. If you leave the transfer time blank, the provider is requested for that whole date; add a time to reserve a one-hour slot.</p>
            </>}
          </fieldset>;
        })}
      </section>

      <label>Notes<textarea name="note" rows={3} placeholder="Share the places or details you have in mind." /></label>
      {error && <p className="form-error" role="alert">{error}</p>}
      {message && <p className="message" role="status" aria-live="polite">{message}</p>}
      <button className="button button-dark" type="submit" disabled={busy}>{busy ? "Sending request…" : "Send booking request"}<span aria-hidden="true">↗</span></button>
    </form>
  </>;
}

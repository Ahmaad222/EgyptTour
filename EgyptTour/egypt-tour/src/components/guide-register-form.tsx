"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";

const weekdays = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

export function GuideRegisterForm() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const router = useRouter();

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    const form = new FormData(event.currentTarget);
    const split = (value: FormDataEntryValue | null) => String(value ?? "").split(",").map((item) => item.trim()).filter(Boolean);
    const payload = {
      name: form.get("name"),
      email: form.get("email"),
      password: form.get("password"),
      phone: form.get("phone"),
      address: form.get("address"),
      city: form.get("city"),
      licenseNumber: form.get("licenseNumber"),
      bio: form.get("bio"),
      yearsExperience: Number(form.get("yearsExperience")),
      languages: split(form.get("languages")),
      cities: split(form.get("cities")),
      pricePerDay: Number(form.get("pricePerDay")),
      workingDays: form.getAll("workingDays").map(Number),
      hasVehicle: form.get("hasVehicle") === "on",
      vehicleType: form.get("vehicleType"),
      vehicleMake: form.get("vehicleMake") || undefined,
      vehicleModel: form.get("vehicleModel") || undefined,
      ...(String(form.get("vehicleYear") || "").trim() ? { vehicleYear: Number(form.get("vehicleYear")) } : {}),
      passengerCapacity: Number(form.get("passengerCapacity") || 3),
      luggageCapacity: Number(form.get("luggageCapacity") || 2),
      vehicleDescription: form.get("vehicleDescription") || undefined,
      ...(String(form.get("vehicleDailyRate") || "").trim() ? { vehicleDailyRate: Number(form.get("vehicleDailyRate")) } : {}),
    };
    try {
      const response = await fetch("/api/guides/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not submit your guide application.");
      if (result.requiresEmailVerification) {
        router.push(`/verify?email=${encodeURIComponent(String(form.get("email") || ""))}`);
      } else {
        router.push("/dashboard");
        router.refresh();
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "The request could not reach the server.");
    } finally {
      setBusy(false);
    }
  }

  return <form className="form-card" onSubmit={submit}>
    <div className="cms-form-grid">
      <label>Full name<input name="name" autoComplete="name" required minLength={2}/></label>
      <label>Email address<input name="email" type="email" autoComplete="email" required/></label>
      <label>Password<input name="password" type="password" autoComplete="new-password" minLength={10} required/></label>
      <label>Phone number<input name="phone" type="tel" autoComplete="tel" required minLength={5}/></label>
      <label>Primary city<select name="city" defaultValue="Cairo & Giza">{["Cairo & Giza","Luxor","Aswan","Alexandria","Red Sea","Fayoum","Western Desert","Sinai"].map((city)=><option key={city}>{city}</option>)}</select></label>
      <label>Business / contact address<input name="address" required minLength={3} placeholder="City, Egypt"/></label>
      <label>Guide licence / professional registration<input name="licenseNumber" required minLength={3}/></label>
      <label>Years of experience<input name="yearsExperience" type="number" min="0" max="70" defaultValue="1" required/></label>
      <label>Languages (comma separated)<input name="languages" placeholder="English, Arabic, French" required/></label>
      <label>Destinations you cover (comma separated)<input name="cities" placeholder="Cairo & Giza, Luxor" required/></label>
      <label>Daily guide fee · USD<input name="pricePerDay" type="number" min="0.01" step="0.01" required/></label>
    </div>
    <label>Professional introduction<textarea name="bio" rows={4} minLength={20} maxLength={2000} required placeholder="Tell travellers about your expertise, special interests and the experiences you lead."/></label>
    <fieldset className="guide-working-days"><legend>Usual working days</legend><div className="cms-flags">{weekdays.map((day,index)=><label key={day}><input name="workingDays" type="checkbox" value={index} defaultChecked/> {day}</label>)}</div></fieldset>
    <fieldset className="guide-working-days guide-vehicle-fields"><legend>Optional · I can guide and drive my own car</legend>
      <label className="guide-vehicle-toggle"><input name="hasVehicle" type="checkbox"/> I offer a private car with my guiding service</label>
      <p className="form-hint">Travellers will be able to choose your guide-only service or add your approved private vehicle when requesting a booking.</p>
      <div className="cms-form-grid">
        <label>Vehicle category<select name="vehicleType" defaultValue="SEDAN">{[["SEDAN","Sedan"],["SUV","SUV"],["VAN","Van"],["MINIBUS","Minibus"],["BUS","Bus"],["LUXURY","Luxury vehicle"]].map(([value,label])=><option value={value} key={value}>{label}</option>)}</select></label>
        <label>Make<input name="vehicleMake" placeholder="Toyota, Hyundai…"/></label>
        <label>Model<input name="vehicleModel" placeholder="Corolla, Tucson…"/></label>
        <label>Year<input name="vehicleYear" type="number" min="1990" max="2035" placeholder="Optional"/></label>
        <label>Passenger seats<input name="passengerCapacity" type="number" min="1" max="100" defaultValue="3"/></label>
        <label>Large bags<input name="luggageCapacity" type="number" min="0" max="100" defaultValue="2"/></label>
        <label>Private car fee · USD/day<input name="vehicleDailyRate" type="number" min="0.01" step="0.01" placeholder="Additional fee per day"/></label>
      </div>
      <label>Vehicle features<textarea name="vehicleDescription" rows={2} maxLength={1000} placeholder="Air conditioning, child seats, luggage space…"/></label>
    </fieldset>
    <p className="form-hint">Your profile, licence details and any vehicle will be reviewed before you appear in public search. Your account can also be used as a traveller account.</p>
    {error && <p className="form-error" role="alert">{error}</p>}
    <button className="button button-dark full-button" disabled={busy}>{busy ? "Submitting application…" : "Create guide account"} <span aria-hidden="true">↗</span></button>
  </form>;
}

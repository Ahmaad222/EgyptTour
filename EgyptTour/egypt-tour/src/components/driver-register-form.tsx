"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";

const serviceOptions = [
  ["AIRPORT_TRANSFER", "Airport pickup and drop-off"],
  ["HOTEL_TRANSFER", "Hotel transfers"],
  ["CITY_TRANSFER", "Private city transfers"],
  ["INTERCITY_TRANSFER", "Travel between cities"],
] as const;

export function DriverRegisterForm() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const router = useRouter();

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    const form = new FormData(event.currentTarget);
    const split = (value: FormDataEntryValue | null) => String(value ?? "").split(",").map((item) => item.trim()).filter(Boolean);
    const year = String(form.get("vehicleYear") ?? "").trim();
    const payload = {
      name: form.get("name"), email: form.get("email"), password: form.get("password"),
      phone: form.get("phone"), address: form.get("address"), city: form.get("city"),
      licenseNumber: form.get("licenseNumber"), bio: form.get("bio"),
      yearsExperience: Number(form.get("yearsExperience")),
      languages: split(form.get("languages")), cities: split(form.get("cities")),
      vehicleType: form.get("vehicleType"), vehicleMake: form.get("vehicleMake"),
      vehicleModel: form.get("vehicleModel"), ...(year ? { vehicleYear: Number(year) } : {}),
      vehicleColor: form.get("vehicleColor"), passengerCapacity: Number(form.get("passengerCapacity")),
      luggageCapacity: Number(form.get("luggageCapacity")), vehicleDescription: form.get("vehicleDescription"),
      price: Number(form.get("price")), pricingModel: form.get("pricingModel"),
      serviceTypes: form.getAll("serviceTypes"),
    };
    try {
      const response = await fetch("/api/drivers/register", {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not submit your driver application.");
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
      <label>Contact address<input name="address" required minLength={3} placeholder="City, Egypt"/></label>
      <label>Driving licence / professional registration<input name="licenseNumber" required minLength={3}/></label>
      <label>Years of professional experience<input name="yearsExperience" type="number" min="0" max="70" defaultValue="1" required/></label>
      <label>Languages (comma separated)<input name="languages" placeholder="English, Arabic" required/></label>
      <label>Areas served (comma separated)<input name="cities" placeholder="Cairo & Giza, Alexandria" required/></label>
    </div>
    <h2 className="form-section-title">Your vehicle</h2>
    <div className="cms-form-grid">
      <label>Vehicle category<select name="vehicleType" defaultValue="SEDAN">{[["SEDAN","Sedan"],["SUV","SUV"],["VAN","Van"],["MINIBUS","Minibus"],["BUS","Bus"],["LUXURY","Luxury vehicle"]].map(([value,label])=><option value={value} key={value}>{label}</option>)}</select></label>
      <label>Make<input name="vehicleMake" required placeholder="Toyota, Hyundai…"/></label>
      <label>Model<input name="vehicleModel" required placeholder="Corolla, Staria…"/></label>
      <label>Year<input name="vehicleYear" type="number" min="1990" max="2035" placeholder="Optional"/></label>
      <label>Colour<input name="vehicleColor" placeholder="Optional"/></label>
      <label>Passenger capacity<input name="passengerCapacity" type="number" min="1" max="100" defaultValue="3" required/></label>
      <label>Luggage capacity (large bags)<input name="luggageCapacity" type="number" min="0" max="100" defaultValue="2" required/></label>
      <label>Price · USD<input name="price" type="number" min="0.01" step="0.01" required/></label>
      <label>Pricing basis<select name="pricingModel"><option value="PER_TRIP">Per trip</option><option value="PER_HOUR">Per hour</option><option value="PER_DAY">Per day</option></select></label>
    </div>
    <label>Vehicle details<textarea name="vehicleDescription" rows={3} maxLength={1000} placeholder="Air conditioning, child seat, accessibility, luggage space…"/></label>
    <label>Driver introduction<textarea name="bio" rows={4} minLength={20} maxLength={2000} required placeholder="Tell travellers about your driving experience and the service you provide."/></label>
    <fieldset className="guide-working-days"><legend>Services you provide</legend><div className="cms-flags">{serviceOptions.map(([value,label])=><label key={value}><input name="serviceTypes" type="checkbox" value={value} defaultChecked={value==="AIRPORT_TRANSFER"}/> {label}</label>)}</div></fieldset>
    <p className="form-hint">Your account, driving details, vehicle and services will be reviewed. Your listings remain hidden until the provider and vehicle are approved. You can also use this account as a traveller.</p>
    {error && <p className="form-error" role="alert">{error}</p>}
    <button className="button button-dark full-button" disabled={busy}>{busy ? "Submitting driver application…" : "Create driver account"} <span aria-hidden="true">↗</span></button>
  </form>;
}

"use client";
import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";

export function AgencyRegisterForm() {
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const router = useRouter();
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setError("");
    const form = new FormData(event.currentTarget);
    const response = await fetch("/api/agencies/register", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(Object.fromEntries(form)) });
    const data = await response.json(); setBusy(false);
    if (!response.ok) { setError(data.error); return; }
    router.push("/dashboard"); router.refresh();
  }
  const fields = [["ownerName", "Your name", "text"], ["email", "Work email", "email"], ["password", "Password (10+ characters)", "password"], ["name", "Agency name", "text"], ["phone", "Phone", "tel"], ["city", "City", "text"], ["address", "Address", "text"], ["licenseNumber", "License number", "text"]];
  return <form className="form-card" onSubmit={submit}>
    {fields.map(([name, label, type]) => <label key={name}>{label}<input name={name} type={type} required minLength={name === "password" ? 10 : undefined} /></label>)}
    <label>About the agency<textarea name="description" rows={3} /></label>
    {error && <p className="form-error" role="alert">{error}</p>}
    <button className="button button-dark full-button" disabled={busy}>{busy ? "Creating…" : "Register agency"}<span>↗</span></button>
  </form>;
}

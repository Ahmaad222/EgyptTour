"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { t, type Locale } from "@/lib/i18n";

const fields = [
  ["ownerName", "agency.ownerName", "text"],
  ["email", "agency.workEmail", "email"],
  ["password", "agency.password", "password"],
  ["name", "agency.name", "text"],
  ["phone", "agency.phone", "tel"],
  ["city", "agency.city", "text"],
  ["address", "agency.address", "text"],
  ["licenseNumber", "agency.license", "text"],
] as const;

export function AgencyRegisterForm({ locale = "en" }: { locale?: Locale }) {
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const router = useRouter();

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    const form = new FormData(event.currentTarget);
    try {
      const response = await fetch("/api/agencies/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(Object.fromEntries(form)),
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data.error || t(locale, "booking.requestError"));
        return;
      }
      router.push("/dashboard");
      router.refresh();
    } catch {
      setError(t(locale, "booking.serverError"));
    } finally {
      setBusy(false);
    }
  }

  return <form className="form-card" onSubmit={submit}>
    {fields.map(([name, key, type]) => <label key={name}>{t(locale, key)}<input name={name} type={type} required minLength={name === "password" ? 10 : undefined} /></label>)}
    <label>{t(locale, "agency.about")}<textarea name="description" rows={3} /></label>
    {error && <p className="form-error" role="alert">{error}</p>}
    <button className="button button-dark full-button" disabled={busy}>{busy ? t(locale, "agency.creating") : t(locale, "agency.submit")}<span>↗</span></button>
  </form>;
}

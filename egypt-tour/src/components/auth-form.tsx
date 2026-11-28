"use client";
import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { t, type Locale } from "@/lib/i18n";

export function AuthForm({ mode, locale = "en" }: { mode: "login" | "register"; locale?: Locale }) {
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const router = useRouter();
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(""); setBusy(true);
    const form = new FormData(event.currentTarget);
    try {
      const response = await fetch(`/api/auth/${mode}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(Object.fromEntries(form)) });
      const result = await response.json();
      if (!response.ok) { setError(result.error || t(locale, "booking.requestError")); return; }
      router.push("/dashboard"); router.refresh();
    } catch {
      setError(t(locale, "booking.serverError"));
    } finally {
      setBusy(false);
    }
  }
  return <form className="form-card" onSubmit={submit}>
    {mode === "register" && <label>{t(locale, "auth.fullName")}<input name="name" required minLength={2} autoComplete="name" /></label>}
    <label>{t(locale, "auth.email")}<input name="email" type="email" required autoComplete="email" /></label>
    <div className="password-control"><label htmlFor={`auth-password-${mode}`}>{t(locale, "auth.password")}</label><span className="password-field"><input id={`auth-password-${mode}`} name="password" type={showPassword ? "text" : "password"} required minLength={mode === "register" ? 10 : 1} autoComplete={mode === "register" ? "new-password" : "current-password"} /><button type="button" className="password-toggle" aria-label={showPassword ? t(locale, "auth.hide") : t(locale, "auth.show")} aria-pressed={showPassword} onClick={() => setShowPassword((visible) => !visible)}>{showPassword ? t(locale, "auth.hide") : t(locale, "auth.show")}</button></span></div>
    {error && <p className="form-error" role="alert">{error}</p>}
    <button className="button button-dark full-button" disabled={busy}>{busy ? t(locale, "auth.wait") : mode === "login" ? t(locale, "auth.login") : t(locale, "auth.createAccount")} <span>↗</span></button>
    {mode === "register" && <p className="form-hint">{t(locale, "auth.verifyHint")}</p>}
  </form>;
}

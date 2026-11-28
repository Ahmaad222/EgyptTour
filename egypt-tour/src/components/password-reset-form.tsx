"use client";

import { useState, type FormEvent } from "react";
import { t, type Locale } from "@/lib/i18n";

export function PasswordResetForm({ mode, token, locale = "en" }: { mode: "request" | "reset"; token?: string; locale?: Locale }) {
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");
    setError("");
    const form = new FormData(event.currentTarget);
    const password = String(form.get("password") || "");
    if (mode === "reset" && password.length < 10) {
      setError(t(locale, "auth.passwordMinimum"));
      return;
    }

    const body = mode === "request" ? { email: form.get("email") } : { token, password };
    setBusy(true);
    try {
      const response = await fetch("/api/auth/password-reset", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data.error || t(locale, "auth.resetFailed"));
        return;
      }
      setMessage(t(locale, mode === "request" ? "auth.resetRequestHint" : "auth.passwordUpdated"));
    } catch {
      setError(t(locale, "auth.requestFailed"));
    } finally {
      setBusy(false);
    }
  }

  return <form className="form-card" onSubmit={submit} style={{ maxWidth: 480 }}>
    {mode === "request"
      ? <label>{t(locale, "auth.email")}<input type="email" name="email" autoComplete="email" required /></label>
      : <label>{t(locale, "auth.newPassword")}<input type="password" name="password" autoComplete="new-password" required /></label>}
    {error && <p className="form-error" role="alert">{error}</p>}
    {message && <p className="message" role="status">{message}</p>}
    <button className="button button-dark" disabled={busy}>
      {busy ? t(locale, "auth.wait") : t(locale, mode === "request" ? "auth.sendResetLink" : "auth.updatePassword")}
    </button>
  </form>;
}

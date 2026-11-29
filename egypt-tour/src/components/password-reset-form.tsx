"use client";
import { useState, type FormEvent } from "react";
export function PasswordResetForm({ mode, token }: { mode: "request" | "reset"; token?: string }) {
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [requested, setRequested] = useState(false);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setMessage(""); setError("");
    const form = new FormData(event.currentTarget);
    const email = String(form.get("email") || "");
    const code = String(form.get("code") || "");
    const password = String(form.get("password") || "");
    if ((mode === "reset" || requested) && password.length < 10) { setError("Password must be at least 10 characters."); return; }
    const body = mode === "request" && !requested ? { email } : token ? { token, password } : { email, code, password };
    setBusy(true);
    try {
      const response = await fetch("/api/auth/password-reset", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      const data = await response.json();
      if (!response.ok) { setError(data.error || "The request could not be completed."); return; }
      if (mode === "request" && !requested) { setRequested(true); setMessage("If the account exists, a six-digit reset code has been sent."); }
      else setMessage("Password updated. You can now log in.");
    } catch { setError("The request failed. Please try again."); }
    finally { setBusy(false); }
  }
  return <form className="form-card" onSubmit={submit} style={{ maxWidth: 480 }}>
    {(mode === "request" || !token) && <label>Email<input type="email" name="email" autoComplete="email" required /></label>}
    {mode === "request" && requested && <><label>Six-digit reset code<input name="code" inputMode="numeric" pattern="[0-9]{6}" maxLength={6} required /></label><label>New password<input type="password" name="password" autoComplete="new-password" minLength={10} required /></label></>}
    {mode === "reset" && <label>New password<input type="password" name="password" autoComplete="new-password" minLength={10} required /></label>}
    {error && <p className="form-error" role="alert">{error}</p>}
    {message && <p className="message" role="status">{message}</p>}
    <button className="button button-dark" disabled={busy}>{busy ? "Please wait…" : mode === "request" && !requested ? "Send reset code" : "Update password"}</button>
  </form>;
}

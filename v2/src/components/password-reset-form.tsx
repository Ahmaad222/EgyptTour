"use client";

import { useState, type FormEvent } from "react";

export function PasswordResetForm({ mode, token }: { mode: "request" | "reset"; token?: string }) {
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
      setError("Password must be at least 10 characters.");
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
        setError(data.error || "The request could not be completed. Please try again.");
        return;
      }
      setMessage(mode === "request"
        ? "If the account exists, a reset link has been sent. Check your inbox and spam folder."
        : "Password updated. You can now log in.");
    } catch {
      setError("The request failed. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return <form className="form-card" onSubmit={submit} style={{ maxWidth: 480 }}>
    {mode === "request"
      ? <label>Email<input type="email" name="email" autoComplete="email" required /></label>
      : <label>New password<input type="password" name="password" autoComplete="new-password" required /></label>}
    {error && <p className="form-error" role="alert">{error}</p>}
    {message && <p className="message" role="status">{message}</p>}
    <button className="button button-dark" disabled={busy}>
      {busy ? "Please wait…" : mode === "request" ? "Send reset link" : "Update password"}
    </button>
  </form>;
}

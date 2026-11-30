"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";

export function VerifyForm({ initialEmail }: { initialEmail?: string }) {
  const [email, setEmail] = useState(initialEmail || "");
  const [code, setCode] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [resending, setResending] = useState(false);
  const router = useRouter();

  async function verify(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setMessage("");
    setBusy(true);
    try {
      const response = await fetch("/api/auth/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, code }),
      });
      const result = await response.json();
      if (!response.ok) {
        setError(result.error || "The code could not be verified.");
        return;
      }
      setMessage("Your email is verified. Taking you to your account…");
      router.push("/dashboard");
      router.refresh();
    } catch {
      setError("Verification could not be completed. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  async function resend() {
    setError("");
    setMessage("");
    setResending(true);
    try {
      const response = await fetch("/api/auth/verification-resend", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const result = await response.json();
      if (!response.ok) setError(result.error || "A new code could not be sent.");
      else setMessage(result.message || "If this account needs verification, a new code has been sent.");
    } catch {
      setError("The request failed. Please try again.");
    } finally {
      setResending(false);
    }
  }

  return (
    <section className="form-card verify-form-card">
      <p className="page-intro">Enter the six-digit code sent to your email address. The code expires after 10 minutes.</p>
      <form onSubmit={verify}>
        <label>Email address<input type="email" value={email} onChange={(event) => setEmail(event.target.value)} autoComplete="email" required /></label>
        <label>Verification code
          <input
            type="text"
            value={code}
            onChange={(event) => setCode(event.target.value.replace(/\D/g, "").slice(0, 6))}
            inputMode="numeric"
            autoComplete="one-time-code"
            pattern="[0-9]{6}"
            minLength={6}
            maxLength={6}
            placeholder="000000"
            required
          />
        </label>
        {error && <p className="form-error" role="alert">{error}</p>}
        {message && <p className="form-hint" role="status">{message}</p>}
        <button className="button button-dark full-button" disabled={busy}>{busy ? "Checking code…" : "Verify email"}<span>↗</span></button>
      </form>
      <button type="button" className="button button-outline full-button" onClick={resend} disabled={resending || !email.trim()}>
        {resending ? "Sending…" : "Resend code"}
      </button>
    </section>
  );
}

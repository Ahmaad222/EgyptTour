"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";

export function AdminVerifyForm({ initialEmail }: { initialEmail?: string }) {
  const [email, setEmail] = useState(initialEmail || "");
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const router = useRouter();

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setBusy(true);
    try {
      const response = await fetch("/api/auth/admin-verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, code }),
      });
      const result = await response.json();
      if (!response.ok) {
        setError(result.error || "The code could not be verified.");
        return;
      }
      router.push("/dashboard");
      router.refresh();
    } catch {
      setError("Verification could not be completed. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="form-card verify-form-card" onSubmit={submit}>
      <p className="page-intro">Enter the one-time administrator code sent to your verified email. It expires after 10 minutes and can only be used once.</p>
      <label>Email address<input type="email" value={email} onChange={(event) => setEmail(event.target.value)} autoComplete="email" required /></label>
      <label>Administrator code
        <input type="text" value={code} onChange={(event) => setCode(event.target.value.replace(/\D/g, "").slice(0, 6))} inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" minLength={6} maxLength={6} placeholder="000000" required />
      </label>
      {error && <p className="form-error" role="alert">{error}</p>}
      <button className="button button-dark full-button" disabled={busy}>{busy ? "Checking code…" : "Verify and sign in"}<span>↗</span></button>
      <p className="form-hint">Didn&apos;t receive a code? Return to administrator sign in and try again.</p>
    </form>
  );
}

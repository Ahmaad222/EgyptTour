"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

export function EmailChangeConfirmForm({ token }: { token: string }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const router = useRouter();

  async function confirm() {
    setBusy(true);
    setError("");
    setMessage("");
    try {
      const response = await fetch("/api/auth/email-change/confirm", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "The email address could not be updated.");
      setMessage(result.message || "Your email address has been updated.");
      router.refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "The email address could not be updated.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="form-card" style={{ maxWidth: 520 }}>
      <p className="page-intro">Confirm this change while signed in to the Egypt Tour account that requested it. The link expires after one hour and can only be used once.</p>
      {error && <p className="form-error" role="alert">{error}</p>}
      {message ? <><p className="form-hint" role="status">{message}</p><Link className="button button-dark full-button" href="/profile">Return to profile</Link></> : (
        <>
          <button className="button button-dark full-button" onClick={confirm} disabled={busy || !token}>{busy ? "Confirming email…" : "Confirm new email address"}<span>↗</span></button>
          <p className="auth-foot">Need to sign in first? <Link href="/login">Log in</Link>, then reopen the confirmation email.</p>
        </>
      )}
    </section>
  );
}

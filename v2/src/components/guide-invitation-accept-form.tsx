"use client";

import { useState } from "react";
import Link from "next/link";

export function GuideInvitationAcceptForm({ token }: { token: string }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  async function accept() {
    setBusy(true);
    setError("");
    setMessage("");
    try {
      const response = await fetch("/api/guide-invitations/accept", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "The invitation could not be accepted.");
      setMessage(data.message || "Your guide account has been linked successfully.");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "The invitation could not be accepted.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="form-card" style={{ maxWidth: 560 }}>
      <p className="page-intro">To protect your account, you must be signed in as a tour guide using the same email address that received this invitation.</p>
      {error && <p className="form-error" role="alert">{error}</p>}
      {message ? <><p className="form-hint" role="status">{message}</p><Link className="button button-dark full-button" href="/dashboard">Go to your dashboard</Link></> : (
        <>
          <button className="button button-dark full-button" onClick={accept} disabled={busy || !token}>{busy ? "Accepting invitation…" : "Accept invitation"}<span>↗</span></button>
          <p className="auth-foot">Need to sign in? <Link href="/login">Log in</Link></p>
          <p className="auth-foot">Don&apos;t have a guide account yet? <Link href="/register">Create a guide account</Link>, then reopen this invitation email.</p>
        </>
      )}
    </section>
  );
}

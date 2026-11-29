"use client";
import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
export function VerifyForm({ token, initialEmail }: { token?: string; initialEmail?: string }) {
  const [email, setEmail] = useState(initialEmail || "");
  const [code, setCode] = useState("");
  const [message, setMessage] = useState(token ? "Checking your verification link…" : "");
  const [busy, setBusy] = useState(false);
  const router = useRouter();
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setMessage("");
    try {
      const response = await fetch("/api/auth/verify", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(token ? { token } : { email, code }) });
      const data = await response.json();
      if (!response.ok) { setMessage(data.error || "Verification failed."); return; }
      setMessage("Your email is verified. Your account is ready.");
      router.push("/dashboard");
      router.refresh();
    } catch { setMessage("Could not verify your email. Please try again."); }
    finally { setBusy(false); }
  }
  async function resend() {
    setBusy(true); setMessage("");
    try {
      const response = await fetch("/api/auth/verification-resend", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email }) });
      const data = await response.json(); setMessage(response.ok ? data.message : data.error);
    } catch { setMessage("Could not send a new code."); }
    finally { setBusy(false); }
  }
  return <div className="form-card" style={{ maxWidth: 480 }}>
    <p>Enter the six-digit code sent to your email address. The code expires after 10 minutes.</p>
    <form onSubmit={submit}>
      <label>Email address<input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="email" /></label>
      {!token && <label>Verification code<input inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength={6} value={code} onChange={(e) => setCode(e.target.value.replace(/\\D/g, "").slice(0, 6))} required /></label>}
      <button className="button button-dark full-button" disabled={busy}>{busy ? "Please wait…" : "Verify email"}</button>
    </form>
    <button type="button" className="text-link" onClick={resend} disabled={busy || !email}>Resend code</button>
    {message && <p className="message" role="status">{message}</p>}
  </div>;
}

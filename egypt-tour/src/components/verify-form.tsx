"use client";
import { useEffect, useRef, useState, type FormEvent } from "react";

export function VerifyForm({ token }: { token?: string }) {
  const [message, setMessage] = useState(token ? "Verifying your link…" : "No verification token was provided.");
  const [email, setEmail] = useState("");
  const [resendMessage, setResendMessage] = useState("");
  const verificationStarted = useRef(false);
  useEffect(() => {
    if (token && !verificationStarted.current) {
      verificationStarted.current = true;
      void fetch("/api/auth/verify", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ token }) })
        .then(async (response) => { const data = await response.json(); setMessage(response.ok ? "Your email is verified." : data.error); })
        .catch(() => setMessage("Verification could not be completed. Request a fresh link and try again."));
    }
  }, [token]);
  async function resend(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setResendMessage("");
    try {
      const response = await fetch("/api/auth/verification-resend", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email }) });
      const data = await response.json();
      setResendMessage(response.ok ? data.message : data.error);
    } catch { setResendMessage("The request failed. Please try again."); }
  }
  return <>
    <p className="message">{message}</p>
    {message !== "Your email is verified." && <form className="form-card" onSubmit={resend} style={{ maxWidth: 480 }}><label>Email address<input type="email" value={email} onChange={(event) => setEmail(event.target.value)} required /></label><button className="button button-outline">Send a new verification link</button>{resendMessage && <p className="form-hint" role="status">{resendMessage}</p>}</form>}
  </>;
}

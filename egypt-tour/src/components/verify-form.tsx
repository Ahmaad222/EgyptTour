"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { t, type Locale } from "@/lib/i18n";

export function VerifyForm({ token, locale = "en" }: { token?: string; locale?: Locale }) {
  const [message, setMessage] = useState(token ? t(locale, "auth.verifying") : t(locale, "auth.noToken"));
  const [email, setEmail] = useState("");
  const [resendMessage, setResendMessage] = useState("");
  const verificationStarted = useRef(false);

  useEffect(() => {
    if (token && !verificationStarted.current) {
      verificationStarted.current = true;
      void fetch("/api/auth/verify", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ token }) })
        .then(async (response) => {
          await response.json();
          setMessage(response.ok ? t(locale, "auth.emailVerified") : t(locale, "auth.verifyFailed"));
        })
        .catch(() => setMessage(t(locale, "auth.verifyFailed")));
    }
  }, [token, locale]);

  async function resend(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setResendMessage("");
    try {
      const response = await fetch("/api/auth/verification-resend", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email }) });
      const data = await response.json();
      setResendMessage(response.ok ? data.message : data.error || t(locale, "auth.requestFailed"));
    } catch {
      setResendMessage(t(locale, "auth.requestFailed"));
    }
  }

  return <>
    <p className="message" role="status" aria-live="polite">{message}</p>
    {message !== t(locale, "auth.emailVerified") && <form className="form-card" onSubmit={resend} style={{ maxWidth: 480 }}><label>{t(locale, "auth.email")}<input type="email" value={email} onChange={(event) => setEmail(event.target.value)} required /></label><button className="button button-outline">{t(locale, "auth.sendNewVerification")}</button>{resendMessage && <p className="form-hint" role="status">{resendMessage}</p>}</form>}
  </>;
}

"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";

export function PaymentReturnClient({ provider, sessionId, token, paymentId }: { provider: string; sessionId?: string; token?: string; paymentId?: string }) {
  const [state, setState] = useState<"checking" | "success" | "error">("checking");
  const [message, setMessage] = useState("Verifying your payment securely…");
  const started = useRef(false);
  useEffect(() => {
    if (started.current) return;
    started.current = true;
    let live = true;
    fetch("/api/payments/return", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ provider, sessionId, token, paymentId }),
    }).then(async (response) => {
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Payment verification failed.");
      if (live) { setState("success"); setMessage(data.message || "Payment confirmed."); }
    }).catch((error) => {
      if (live) { setState("error"); setMessage(error instanceof Error ? error.message : "Payment could not be verified."); }
    });
    return () => { live = false; };
  }, [provider, sessionId, token, paymentId]);

  return <main className="payment-return-page page-shell">
    <div className="payment-return-card">
      <span className={`payment-return-icon payment-return-icon--${state}`}>{state === "checking" ? "…" : state === "success" ? "✓" : "!"}</span>
      <p className="eyebrow">EGYPTTOUR SECURE CHECKOUT</p>
      <h1>{state === "checking" ? "Checking your payment" : state === "success" ? "Payment confirmed" : "Payment not confirmed"}</h1>
      <p>{message}</p>
      {state !== "checking" && <Link className="button button-dark" href="/dashboard">Go to my bookings ↗</Link>}
    </div>
  </main>;
}

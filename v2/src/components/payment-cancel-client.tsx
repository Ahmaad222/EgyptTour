"use client";

import { useEffect } from "react";
import Link from "next/link";

export function PaymentCancelClient({ paymentId }: { paymentId?: string }) {
  useEffect(() => {
    if (paymentId) void fetch("/api/payments/cancel", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ paymentId }) });
  }, [paymentId]);
  return <main className="payment-return-page page-shell"><div className="payment-return-card">
    <span className="payment-return-icon payment-return-icon--error">×</span>
    <p className="eyebrow">EGYPTTOUR SECURE CHECKOUT</p>
    <h1>Payment not completed</h1>
    <p>Your booking is still available. The secure checkout may remain open, so return to your bookings to resume the same payment rather than starting a second one.</p>
    <Link className="button button-dark" href="/dashboard">Return to my bookings ↗</Link>
  </div></main>;
}

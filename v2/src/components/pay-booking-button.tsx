"use client";

import { useEffect, useState } from "react";

type Provider = "KASHIER" | "PAYPAL";
type PaymentConfig = { providers: { kashier: boolean; paypal: boolean } };

export function PayBookingButton({ bookingId, amount, paymentStatus }: { bookingId: string; amount: string; paymentStatus?: string }) {
  const [config, setConfig] = useState<PaymentConfig["providers"]>({ kashier: false, paypal: false });
  const [provider, setProvider] = useState<Provider>("KASHIER");
  const [loadingConfig, setLoadingConfig] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let live = true;
    fetch("/api/payments/config", { cache: "no-store" }).then((response) => response.json()).then((data: PaymentConfig) => {
      if (!live) return;
      setConfig(data.providers);
      setProvider(data.providers.kashier ? "KASHIER" : "PAYPAL");
    }).catch(() => { if (live) setError("Payment options could not be loaded."); }).finally(() => { if (live) setLoadingConfig(false); });
    return () => { live = false; };
  }, []);

  if (paymentStatus === "SUCCEEDED") return <span className="payment-status-paid">Paid ✓</span>;
  if (paymentStatus === "PARTIALLY_REFUNDED") return <span className="payment-status-pending">Partially refunded · Contact support</span>;
  const enabled = provider === "KASHIER" ? config.kashier : config.paypal;
  const anyEnabled = config.kashier || config.paypal;

  async function startCheckout() {
    setBusy(true);
    setError("");
    try {
      const response = await fetch(`/api/bookings/${bookingId}/payments`, {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ provider }),
      });
      const result = await response.json();
      if (!response.ok || !result.checkoutUrl) throw new Error(result.error || "Checkout could not be started.");
      window.location.assign(result.checkoutUrl);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Checkout could not be started.");
      setBusy(false);
    }
  }

  return <div className="pay-booking-action">
    <small className="pay-booking-step">Step 3 · Secure payment after confirmation</small>
    <label>Payment method
      <select value={provider} onChange={(event) => setProvider(event.target.value as Provider)} disabled={loadingConfig || busy}>
        <option value="KASHIER" disabled={!config.kashier}>Visa · Mastercard · American Express{!config.kashier ? " (setup pending)" : ""}</option>
        <option value="PAYPAL" disabled={!config.paypal}>PayPal{!config.paypal ? " (setup pending)" : ""}</option>
      </select>
    </label>
    <button type="button" className="button button-dark" disabled={loadingConfig || busy || !enabled} onClick={startCheckout}>
      {busy ? "Opening secure checkout…" : paymentStatus === "PENDING" ? `Resume secure checkout · $${Number(amount).toFixed(2)}` : paymentStatus === "FAILED" ? `Try payment again · $${Number(amount).toFixed(2)}` : `Pay $${Number(amount).toFixed(2)} USD`}
    </button>
    {!loadingConfig && !anyEnabled && <small>Checkout is not live yet. Add the Kashier and/or PayPal server credentials to enable payments.</small>}
    {error && <small className="form-error" role="alert">{error}</small>}
  </div>;
}

import { createHmac, timingSafeEqual } from "node:crypto";

export type CheckoutProvider = "KASHIER" | "PAYPAL";

export function paymentAvailability() {
  return {
    kashier: Boolean(process.env.KASHIER_SECRET_KEY && process.env.KASHIER_API_KEY && process.env.KASHIER_MERCHANT_ID),
    paypal: Boolean(process.env.PAYPAL_CLIENT_ID && process.env.PAYPAL_CLIENT_SECRET),
  };
}

export function appBaseUrl(requestUrl?: string) {
  const configured = process.env.APP_URL || process.env.APP_ORIGIN;
  return (configured || (requestUrl ? new URL(requestUrl).origin : "http://localhost:3000")).replace(/\/$/, "");
}

function kashierBaseUrl() {
  return process.env.KASHIER_MODE === "live" ? "https://api.kashier.io" : "https://test-api.kashier.io";
}

function paypalBaseUrl() {
  return process.env.PAYPAL_ENV === "live" ? "https://api-m.paypal.com" : "https://api-m.sandbox.paypal.com";
}

export async function createKashierCheckout(input: {
  paymentId: string; bookingId: string; amount: string; currency: string; email: string; touristId: string; requestUrl: string;
}) {
  const secretKey = process.env.KASHIER_SECRET_KEY;
  const apiKey = process.env.KASHIER_API_KEY;
  const merchantId = process.env.KASHIER_MERCHANT_ID;
  if (!secretKey || !apiKey || !merchantId) throw new Error("Card checkout is not configured. Add the Kashier merchant ID, API key and secret key.");
  if (!["EGP", "USD", "GBP", "EUR"].includes(input.currency)) throw new Error("Kashier does not support this booking currency.");
  const base = appBaseUrl(input.requestUrl);
  const redirect = `${base}/checkout/return?provider=kashier&paymentId=${encodeURIComponent(input.paymentId)}`;
  const webhook = process.env.KASHIER_WEBHOOK_URL || `${base}/api/webhooks/kashier`;
  const payload = {
    expireAt: new Date(Date.now() + 60 * 60 * 1000).toISOString(),
    maxFailureAttempts: 3,
    paymentType: "credit",
    amount: Number(input.amount).toFixed(2),
    currency: input.currency,
    order: input.paymentId,
    merchantId,
    merchantRedirect: encodeURIComponent(redirect),
    display: "en",
    type: "one-time",
    allowedMethods: "card",
    defaultMethod: "card",
    failureRedirect: false,
    brandColor: "#174C3D",
    description: `EgyptTour booking ${input.bookingId}`.slice(0, 119),
    manualCapture: false,
    customer: { email: input.email, reference: input.touristId },
    enable3DS: true,
    serverWebhook: webhook,
    metaData: { paymentId: input.paymentId, bookingId: input.bookingId },
  };
  const response = await fetch(`${kashierBaseUrl()}/v3/payment/sessions`, {
    method: "POST",
    headers: { Authorization: secretKey, "api-key": apiKey, "Content-Type": "application/json" },
    body: JSON.stringify(payload), cache: "no-store",
  });
  const body = await response.json();
  if (!response.ok || !body._id || !body.sessionUrl) {
    throw new Error(body.message || body.error?.cause || "Kashier could not create the card checkout session.");
  }
  return { id: body._id as string, url: body.sessionUrl as string };
}

export async function retrieveKashierPayment(sessionId: string) {
  const secretKey = process.env.KASHIER_SECRET_KEY;
  if (!secretKey) throw new Error("Kashier is not configured.");
  const response = await fetch(`${kashierBaseUrl()}/v3/payment/sessions/${encodeURIComponent(sessionId)}/payment`, {
    headers: { Authorization: secretKey }, cache: "no-store",
  });
  const body = await response.json();
  if (!response.ok || !body.data) throw new Error("The card payment could not be verified with Kashier.");
  return body.data as {
    sessionId: string; status: string; merchantOrderId: string; amount: string; currency: string;
    orderId?: string; transactionId?: string; method?: string;
  };
}

export async function verifyKashierWebhook(input: { headers: Headers; event: unknown }) {
  const apiKey = process.env.KASHIER_API_KEY;
  if (!apiKey) throw new Error("Kashier webhook verification is not configured.");
  const signature = input.headers.get("x-kashier-signature") || "";
  const event = input.event as { data?: Record<string, unknown> };
  const data = event.data;
  const keys = data?.signatureKeys;
  if (!data || !Array.isArray(keys) || !keys.every((key) => typeof key === "string")) return false;
  const sorted = [...keys as string[]].sort((a, b) => a.localeCompare(b));
  if (sorted.some((key) => !(key in data))) return false;
  const encodeValue = (value: unknown) => encodeURIComponent(String(value)).replace(/[!'()*]/g, (char) => `%${char.charCodeAt(0).toString(16).toUpperCase()}`);
  const payload = sorted.map((key) => `${key}=${encodeValue(data[key])}`).join("&");
  const expected = createHmac("sha256", apiKey).update(payload).digest("hex");
  if (!/^[a-f0-9]{64}$/i.test(signature)) return false;
  const received = Buffer.from(signature, "hex");
  const computed = Buffer.from(expected, "hex");
  return received.length === computed.length && timingSafeEqual(received, computed);
}

async function paypalAccessToken() {
  const clientId = process.env.PAYPAL_CLIENT_ID;
  const secret = process.env.PAYPAL_CLIENT_SECRET;
  if (!clientId || !secret) throw new Error("PayPal checkout is not configured.");
  const basic = Buffer.from(`${clientId}:${secret}`).toString("base64");
  const response = await fetch(`${paypalBaseUrl()}/v1/oauth2/token`, {
    method: "POST", headers: { Authorization: `Basic ${basic}`, "Content-Type": "application/x-www-form-urlencoded" },
    body: "grant_type=client_credentials", cache: "no-store",
  });
  const body = await response.json();
  if (!response.ok || !body.access_token) throw new Error("PayPal could not authorize the checkout request.");
  return body.access_token as string;
}

async function paypalRequest(path: string, method: string, payload?: unknown) {
  const token = await paypalAccessToken();
  const response = await fetch(`${paypalBaseUrl()}${path}`, {
    method,
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    ...(payload === undefined ? {} : { body: JSON.stringify(payload) }),
    cache: "no-store",
  });
  const body = await response.json();
  if (!response.ok) throw new Error(body.message || "PayPal could not complete the checkout request.");
  return body;
}

export async function createPaypalOrder(input: {
  paymentId: string; bookingId: string; amount: string; currency: string; requestUrl: string;
}) {
  const base = appBaseUrl(input.requestUrl);
  const order = await paypalRequest("/v2/checkout/orders", "POST", {
    intent: "CAPTURE",
    purchase_units: [{
      reference_id: input.bookingId, custom_id: input.paymentId, invoice_id: input.paymentId,
      description: `EgyptTour booking ${input.bookingId}`,
      amount: { currency_code: input.currency, value: Number(input.amount).toFixed(2) },
    }],
    application_context: {
      brand_name: "EgyptTour", user_action: "PAY_NOW", shipping_preference: "NO_SHIPPING",
      return_url: `${base}/checkout/return?provider=paypal&paymentId=${encodeURIComponent(input.paymentId)}`,
      cancel_url: `${base}/checkout/cancelled?paymentId=${encodeURIComponent(input.paymentId)}`,
    },
  });
  const approve = (order.links as { rel: string; href: string }[] | undefined)?.find((link) => link.rel === "approve");
  if (!order.id || !approve?.href) throw new Error("PayPal did not return an approval link.");
  return { id: order.id as string, url: approve.href };
}

type PaypalOrderResult = {
  id: string; status: string; purchase_units?: { custom_id?: string; payments?: { captures?: { id: string; status: string; amount: { value: string; currency_code: string } }[] } }[];
};

export async function capturePaypalOrder(orderId: string) {
  return paypalRequest(`/v2/checkout/orders/${encodeURIComponent(orderId)}/capture`, "POST", {}) as Promise<PaypalOrderResult>;
}

export async function retrievePaypalOrder(orderId: string) {
  return paypalRequest(`/v2/checkout/orders/${encodeURIComponent(orderId)}`, "GET") as Promise<PaypalOrderResult>;
}

export async function verifyPaypalWebhook(input: { headers: Headers; event: unknown }) {
  const webhookId = process.env.PAYPAL_WEBHOOK_ID;
  if (!webhookId) throw new Error("PayPal webhook verification is not configured.");
  const header = (name: string) => input.headers.get(name) || "";
  const payload = {
    auth_algo: header("paypal-auth-algo"),
    cert_url: header("paypal-cert-url"),
    transmission_id: header("paypal-transmission-id"),
    transmission_sig: header("paypal-transmission-sig"),
    transmission_time: header("paypal-transmission-time"),
    webhook_id: webhookId,
    webhook_event: input.event,
  };
  if (Object.values(payload).some((value) => !value)) return false;
  const result = await paypalRequest("/v1/notifications/verify-webhook-signature", "POST", payload);
  return result.verification_status === "SUCCESS";
}

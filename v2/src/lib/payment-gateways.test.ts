import { afterEach, describe, expect, it } from "vitest";
import { verifyKashierWebhook } from "@/lib/payment-gateways";

describe("Kashier webhook signature verification", () => {
  const previous = process.env.KASHIER_API_KEY;
  afterEach(() => {
    if (previous === undefined) delete process.env.KASHIER_API_KEY;
    else process.env.KASHIER_API_KEY = previous;
  });

  it("matches the published Kashier SHA256 HMAC example", async () => {
    process.env.KASHIER_API_KEY = "11111";
    const data = {
      amount: 1,
      channel: "online | e-commerce",
      currency: "EGP",
      kashierOrderId: "9ad06b17-755b-4e21-9774-aff3e2726ac9",
      merchantOrderId: "1653481557813",
      method: "card",
      orderReference: "TEST-ORD-38855",
      status: "SUCCESS",
      transactionId: "TX-249893963",
      transactionResponseCode: "00",
      signatureKeys: ["amount", "channel", "currency", "kashierOrderId", "merchantOrderId", "method", "orderReference", "status", "transactionId", "transactionResponseCode"],
    };
    const headers = new Headers({ "x-kashier-signature": "9610477b2255b2a8ef84fd89adfaa5f1305ff9c20324205851890f1ea03109f4" });
    expect(await verifyKashierWebhook({ headers, event: { event: "pay", data } })).toBe(true);
    expect(await verifyKashierWebhook({ headers: new Headers({ "x-kashier-signature": "0".repeat(64) }), event: { event: "pay", data } })).toBe(false);
  });
});

import { describe, expect, it } from "vitest";
import { isCronAuthorized } from "@/lib/cron-auth";

describe("scheduled job authorization", () => {
  const secret = "a-long-random-cron-secret-value";
  it("accepts only the exact bearer secret", () => {
    expect(isCronAuthorized(new Request("https://example.test/api/cron", { headers: { authorization: `Bearer ${secret}` } }), secret)).toBe(true);
  });
  it("rejects missing secrets, missing headers, wrong schemes and mismatched values", () => {
    const request = new Request("https://example.test/api/cron", { headers: { authorization: `Bearer ${secret}x` } });
    expect(isCronAuthorized(request, undefined)).toBe(false);
    expect(isCronAuthorized(new Request("https://example.test/api/cron"), secret)).toBe(false);
    expect(isCronAuthorized(new Request("https://example.test/api/cron", { headers: { authorization: `Basic ${secret}` } }), secret)).toBe(false);
    expect(isCronAuthorized(request, secret)).toBe(false);
  });
});

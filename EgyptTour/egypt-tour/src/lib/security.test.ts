import { afterEach, describe, expect, it, vi } from "vitest";
import { randomUUID } from "node:crypto";
import { assertSameOrigin, localPreviewOrigin, rateLimit } from "@/lib/security";

afterEach(() => { vi.useRealTimers(); vi.unstubAllEnvs(); });

describe("request origin protection", () => {
  it("allows a configured same-origin mutation", () => {
    expect(() => assertSameOrigin(new Request("http://localhost:3000/api/bookings", { method: "POST", headers: { origin: "http://localhost:3000" } }))).not.toThrow();
  });

  it("rejects foreign, malformed, and missing browser origins", () => {
    const cases: Record<string, string>[] = [
      { origin: "https://attacker.example" },
      { origin: "not a url" },
      { origin: "http://localhost:3000/api" },
      {},
    ];
    for (const headers of cases) expect(() => assertSameOrigin(new Request("http://localhost:3000/api/bookings", { method: "POST", headers }))).toThrow("Forbidden");
  });

  it("accepts a same-origin Referer fallback and rejects an unsafe one", () => {
    expect(() => assertSameOrigin(new Request("http://localhost:3000/api/bookings", { method: "POST", headers: { referer: "http://localhost:3000/dashboard" } }))).not.toThrow();
    expect(() => assertSameOrigin(new Request("http://localhost:3000/api/bookings", { method: "POST", headers: { referer: "https://attacker.example/dashboard" } }))).toThrow("Forbidden");
  });

  it("does not trust forwarded host headers to choose the trusted origin", () => {
    const request = new Request("http://localhost:3000/api/bookings", { method: "POST", headers: { origin: "https://attacker.example", "x-forwarded-host": "localhost:3000", "x-forwarded-proto": "http" } });
    expect(() => assertSameOrigin(request)).toThrow("Forbidden");
  });

  it("allows HTTP only for the guarded local E2E test process in production mode", () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("APP_ORIGIN", "http://localhost:3100");
    vi.stubEnv("DATABASE_URL_TEST", "postgresql://egypt:pw@127.0.0.1:55432/egypt_tour_test?schema=public");
    vi.stubEnv("E2E_ALLOW_LOCAL_EMAIL_PREVIEW", "true");
    vi.stubEnv("E2E_EMAIL_PREVIEW_FILE", "C:\\temp\\private-e2e-preview.json");
    expect(localPreviewOrigin()).toBe("http://localhost:3100");
    expect(() => assertSameOrigin(new Request("http://localhost:3100/api/auth/verify", { method: "POST", headers: { origin: "http://localhost:3100" } }))).not.toThrow();
  });

  it("keeps production HTTP previews disabled for an unverified or remote database", () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("APP_ORIGIN", "http://localhost:3100");
    vi.stubEnv("DATABASE_URL_TEST", "postgresql://egypt:pw@remote.example:5432/egypt_tour_test?schema=public");
    vi.stubEnv("E2E_ALLOW_LOCAL_EMAIL_PREVIEW", "true");
    vi.stubEnv("E2E_EMAIL_PREVIEW_FILE", "C:\\temp\\private-e2e-preview.json");
    expect(localPreviewOrigin()).toBeUndefined();
    expect(() => assertSameOrigin(new Request("http://localhost:3100/api/auth/verify", { method: "POST", headers: { origin: "http://localhost:3100" } }))).toThrow("Forbidden");
  });
});

describe("account based process-local rate limits", () => {
  it("returns 429 with Retry-After when one account exceeds its limit", () => {
    const key = `auth-test-${randomUUID()}`;
    const request = new Request("http://localhost:3000/api/auth/login", { headers: { "x-real-ip": randomUUID() } });
    expect(rateLimit(request, key, 1, 60_000, "User@Example.local")).toBeNull();
    const limited = rateLimit(request, key, 1, 60_000, "user@example.local");
    expect(limited?.status).toBe(429);
    expect(Number(limited?.headers.get("retry-after"))).toBeGreaterThan(0);
  });

  it("cannot be evaded by changing forwarded IP headers and resets after the window", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-11-27T12:00:00Z"));
    const key = `auth-reset-${randomUUID()}`;
    const first = new Request("http://localhost:3000/api/auth/login", { headers: { "x-forwarded-for": "198.51.100.1" } });
    const changed = new Request("http://localhost:3000/api/auth/login", { headers: { "x-forwarded-for": "203.0.113.8", "x-real-ip": "203.0.113.8" } });
    expect(rateLimit(first, key, 1, 1000, "target@example.local")).toBeNull();
    expect(rateLimit(changed, key, 1, 1000, "target@example.local")?.status).toBe(429);
    vi.advanceTimersByTime(1001);
    expect(rateLimit(changed, key, 1, 1000, "target@example.local")).toBeNull();
  });
});

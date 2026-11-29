import { createHash } from "node:crypto";
import { NextResponse } from "next/server";
import { validateTestDatabaseUrl } from "./test-database-safety.mjs";

type Bucket = { count: number; resetAt: number };
const buckets = new Map<string, Bucket>();

function isolatedE2EProcess() {
  if (process.env.E2E_ALLOW_LOCAL_EMAIL_PREVIEW !== "true" || !process.env.E2E_EMAIL_PREVIEW_FILE || !process.env.DATABASE_URL_TEST) return false;
  try {
    validateTestDatabaseUrl(process.env.DATABASE_URL_TEST);
    return new URL(process.env.APP_ORIGIN || "").origin === "http://localhost:3100";
  } catch {
    return false;
  }
}

function trustedOrigin(): string {
  const configured = process.env.APP_ORIGIN || (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : undefined);
  if (!configured && process.env.NODE_ENV === "production") throw new Error("Forbidden");
  const candidate = configured || "http://localhost:3000";
  let url: URL;
  try { url = new URL(candidate); } catch { throw new Error("Forbidden"); }
  if (!new Set(["http:", "https:"]).has(url.protocol) || url.username || url.password || url.pathname !== "/" || url.search || url.hash) throw new Error("Forbidden");
  if (process.env.NODE_ENV === "production" && url.protocol !== "https:" && !isolatedE2EProcess()) throw new Error("Forbidden");
  return url.origin;
}

export function assertSameOrigin(request: Request) {
  const expected = trustedOrigin();
  const origin = request.headers.get("origin");
  const referer = request.headers.get("referer");
  const candidate = origin || referer;
  if (!candidate || candidate.toLowerCase() === "null") throw new Error("Forbidden");
  let actual: URL;
  try { actual = new URL(candidate); } catch { throw new Error("Forbidden"); }
  if (actual.username || actual.password || actual.origin !== expected || (origin && origin !== actual.origin)) throw new Error("Forbidden");
}

export function localPreviewOrigin() {
  const isolatedE2EPreview = isolatedE2EProcess();
  if (process.env.NODE_ENV === "production" && !isolatedE2EPreview) return undefined;
  return process.env.APP_ORIGIN || "http://localhost:3000";
}

function consume(key: string, limit: number, windowMs: number, now: number) {
  const bucket = buckets.get(key);
  if (!bucket || bucket.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return null;
  }
  bucket.count += 1;
  if (bucket.count <= limit) return null;
  return NextResponse.json(
    { error: "Too many attempts. Please wait and try again." },
    { status: 429, headers: { "Retry-After": String(Math.max(1, Math.ceil((bucket.resetAt - now) / 1000))) } },
  );
}

/**
 * Per-process account and endpoint limits for this local single-instance app.
 * Forwarded-IP headers are deliberately ignored: this Web Request has no
 * authenticated peer address, and clients can forge those headers directly.
 */
export function rateLimit(_request: Request, key: string, limit: number, windowMs: number, identity?: string) {
  const now = Date.now();
  if (buckets.size > 10_000) for (const [bucketKey, bucket] of buckets) if (bucket.resetAt <= now) buckets.delete(bucketKey);
  const global = consume(`${key}:global`, Math.max(100, limit * 50), windowMs, now);
  if (global) return global;
  if (!identity) return null;
  const digest = createHash("sha256").update(identity.trim().toLowerCase()).digest("hex");
  return consume(`${key}:identity:${digest}`, limit, windowMs, now);
}

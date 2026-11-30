import { describe, expect, it } from "vitest";
import { generateEmailVerificationCode, hashEmailVerificationCode, hasEmailVerificationSecret } from "@/lib/email-verification";

describe("email verification codes", () => {
  it("generates a six digit code including leading zeroes", () => {
    expect(generateEmailVerificationCode()).toMatch(/^\d{6}$/);
  });

  it("hashes codes using a normalized email and a server-side pepper", () => {
    const first = hashEmailVerificationCode("Person@Example.com", "012345", "test-pepper");
    const normalized = hashEmailVerificationCode("person@example.com", "012345", "test-pepper");
    const otherCode = hashEmailVerificationCode("person@example.com", "012346", "test-pepper");
    const otherPepper = hashEmailVerificationCode("person@example.com", "012345", "another-pepper");

    expect(first).toBe(normalized);
    expect(first).not.toBe(otherCode);
    expect(first).not.toBe(otherPepper);
    expect(first).toMatch(/^[a-f0-9]{64}$/);
  });
});

describe("email verification secret configuration", () => {
  it("rejects missing, short, or placeholder production peppers", () => {
    expect(hasEmailVerificationSecret(undefined, "production")).toBe(false);
    expect(hasEmailVerificationSecret("short", "production")).toBe(false);
    expect(hasEmailVerificationSecret("CHANGE_ME_TO_A_LONG_RANDOM_SECRET", "production")).toBe(false);
    expect(hasEmailVerificationSecret("a".repeat(48), "production")).toBe(true);
    expect(hasEmailVerificationSecret(undefined, "development")).toBe(true);
  });
});

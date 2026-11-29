import { describe, expect, it } from "vitest";
import { isEmailVerificationRequired } from "@/lib/auth-config";

describe("isEmailVerificationRequired", () => {
  it("keeps verification disabled when the setting is missing", () => {
    expect(isEmailVerificationRequired(undefined)).toBe(false);
  });

  it("disables verification for false values", () => {
    expect(isEmailVerificationRequired("false")).toBe(false);
    expect(isEmailVerificationRequired(" FALSE ")).toBe(false);
  });

  it("enables verification only when explicitly set to true", () => {
    expect(isEmailVerificationRequired("true")).toBe(true);
    expect(isEmailVerificationRequired("TRUE")).toBe(true);
  });
});

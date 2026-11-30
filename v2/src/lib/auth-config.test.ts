import { describe, expect, it } from "vitest";
import { isAdminEmailOtpRequired, isEmailVerificationRequired } from "@/lib/auth-config";

describe("isEmailVerificationRequired", () => {
  it("honours an explicit environment override", () => {
    expect(isEmailVerificationRequired("true")).toBe(true);
    expect(isEmailVerificationRequired("TRUE")).toBe(true);
    expect(isEmailVerificationRequired("false")).toBe(false);
    expect(isEmailVerificationRequired(" FALSE ")).toBe(false);
  });

  it("requires verification in production but not in an unconfigured preview", () => {
    expect(isEmailVerificationRequired(undefined, { nodeEnv: "production" })).toBe(true);
    expect(isEmailVerificationRequired(undefined, { vercelEnv: "production", nodeEnv: "production" })).toBe(true);
    expect(isEmailVerificationRequired(undefined, { vercelEnv: "preview", nodeEnv: "production" })).toBe(false);
    expect(isEmailVerificationRequired(undefined, { nodeEnv: "development" })).toBe(false);
  });
});

describe("isAdminEmailOtpRequired", () => {
  it("honours an explicit environment override", () => {
    expect(isAdminEmailOtpRequired("true")).toBe(true);
    expect(isAdminEmailOtpRequired("false")).toBe(false);
  });

  it("requires a second factor in production but not an unconfigured preview", () => {
    expect(isAdminEmailOtpRequired(undefined, { vercelEnv: "production", nodeEnv: "production" })).toBe(true);
    expect(isAdminEmailOtpRequired(undefined, { vercelEnv: "preview", nodeEnv: "production" })).toBe(false);
    expect(isAdminEmailOtpRequired(undefined, { nodeEnv: "development" })).toBe(false);
  });
});

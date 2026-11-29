import { describe, expect, it } from "vitest";
import { calculateCommissionAmounts } from "./commission";

describe("calculateCommissionAmounts", () => {
  it("calculates commission and provider net from the agreed booking total", () => {
    const result = calculateCommissionAmounts("250.00", 1_250);
    expect(result.grossAmount.toFixed(2)).toBe("250.00");
    expect(result.commissionAmount.toFixed(2)).toBe("31.25");
    expect(result.providerNetAmount.toFixed(2)).toBe("218.75");
  });

  it("uses decimal half-up rounding for currency amounts", () => {
    const result = calculateCommissionAmounts("0.05", 1_000);
    expect(result.commissionAmount.toFixed(2)).toBe("0.01");
    expect(result.providerNetAmount.toFixed(2)).toBe("0.04");
  });

  it("accepts a zero-value booking without creating a negative provider balance", () => {
    const result = calculateCommissionAmounts("0.00", 1_000);
    expect(result.commissionAmount.toFixed(2)).toBe("0.00");
    expect(result.providerNetAmount.toFixed(2)).toBe("0.00");
  });

  it("rejects rates outside the supported percentage range", () => {
    expect(() => calculateCommissionAmounts("100.00", 0)).toThrow(/between 1 and 10,000/);
    expect(() => calculateCommissionAmounts("100.00", 10_001)).toThrow(/between 1 and 10,000/);
  });

  it("rejects invalid or negative commission bases", () => {
    expect(() => calculateCommissionAmounts("-1.00", 1_000)).toThrow(/non-negative/);
    expect(() => calculateCommissionAmounts("not-a-price", 1_000)).toThrow();
  });
});

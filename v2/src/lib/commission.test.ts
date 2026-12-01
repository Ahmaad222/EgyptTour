import { describe, expect, it } from "vitest";
import { Prisma } from "@prisma/client";
import { calculateCommissionAmount } from "@/lib/commission";

describe("EgyptTour 5% platform commission", () => {
  it("calculates 5% of a confirmed gross amount", () => {
    expect(calculateCommissionAmount(new Prisma.Decimal("100.00"), 500).toFixed(2)).toBe("5.00");
    expect(calculateCommissionAmount(new Prisma.Decimal("249.99"), 500).toFixed(2)).toBe("12.50");
  });
  it("rejects rates outside the allowed basis-point range", () => {
    expect(() => calculateCommissionAmount(new Prisma.Decimal("100"), 0)).toThrow();
    expect(() => calculateCommissionAmount(new Prisma.Decimal("100"), 10001)).toThrow();
  });
});

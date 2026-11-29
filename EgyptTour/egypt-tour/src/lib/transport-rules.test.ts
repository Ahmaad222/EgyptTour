import { describe, expect, it } from "vitest";
import { calculateTransportEstimate, isValidTransportModeOwners, transportUnits } from "@/lib/transport-rules";

describe("private transport service rules", () => {
  it("requires a driver for driver-only services", () => {
    expect(isValidTransportModeOwners("DRIVER_ONLY", "driver-1", null)).toBe(true);
    expect(isValidTransportModeOwners("DRIVER_ONLY", null, null)).toBe(false);
    expect(isValidTransportModeOwners("DRIVER_ONLY", "driver-1", "guide-1")).toBe(false);
  });

  it("requires both a driver and guide for combined services", () => {
    expect(isValidTransportModeOwners("DRIVER_AND_GUIDE", "driver-1", "guide-1")).toBe(true);
    expect(isValidTransportModeOwners("DRIVER_AND_GUIDE", "driver-1", null)).toBe(false);
    expect(isValidTransportModeOwners("DRIVER_AND_GUIDE", null, "guide-1")).toBe(false);
  });

  it("requires a guide and no separate driver when the guide drives", () => {
    expect(isValidTransportModeOwners("GUIDE_AS_DRIVER", null, "guide-1")).toBe(true);
    expect(isValidTransportModeOwners("GUIDE_AS_DRIVER", "driver-1", "guide-1")).toBe(false);
    expect(isValidTransportModeOwners("GUIDE_AS_DRIVER", null, null)).toBe(false);
  });

  it("rounds hourly and daily billing units up so partial units are not undercharged", () => {
    const start = new Date("2026-12-01T08:00:00.000Z");
    expect(transportUnits("PER_TRIP", start, new Date("2026-12-01T10:10:00.000Z"))).toBe(1);
    expect(transportUnits("PER_HOUR", start, new Date("2026-12-01T10:10:00.000Z"))).toBe(3);
    expect(transportUnits("PER_DAY", start, new Date("2026-12-02T09:00:00.000Z"))).toBe(2);
  });

  it("adds the guide daily fee only for guide-as-driver services", () => {
    const startAt = new Date("2026-12-01T08:00:00.000Z");
    const endAt = new Date("2026-12-02T09:00:00.000Z");
    expect(calculateTransportEstimate({ mode: "GUIDE_AS_DRIVER", pricingModel: "PER_DAY", baseRate: 40, guideDailyRate: 75, startAt, endAt }))
      .toEqual({ units: 2, days: 2, transportPrice: 80, guidePrice: 150, estimatedPrice: 230 });
    expect(calculateTransportEstimate({ mode: "DRIVER_ONLY", pricingModel: "PER_TRIP", baseRate: 60, guideDailyRate: 75, startAt, endAt }))
      .toEqual({ units: 1, days: 2, transportPrice: 60, guidePrice: 0, estimatedPrice: 60 });
  });
});

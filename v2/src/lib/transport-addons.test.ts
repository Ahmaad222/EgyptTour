import { describe, expect, it } from "vitest";
import { calculateTransportAddOnPrice, validateTransferLocation } from "./transport-addons";

describe("optional booking transport add-ons", () => {
  it("prices per-trip transfers once", () => {
    expect(calculateTransportAddOnPrice({ unitPrice: "35.00", pricingModel: "PER_TRIP", durationHours: 3 }).toFixed(2)).toBe("35.00");
  });
  it("prices hourly transfers by hours and daily services as one dated segment", () => {
    expect(calculateTransportAddOnPrice({ unitPrice: 12, pricingModel: "PER_HOUR", durationHours: 3 }).toFixed(2)).toBe("36.00");
    expect(calculateTransportAddOnPrice({ unitPrice: 50, pricingModel: "PER_DAY", durationHours: 3 }).toFixed(2)).toBe("50.00");
  });
  it("rejects invalid prices and durations", () => {
    expect(() => calculateTransportAddOnPrice({ unitPrice: 0, pricingModel: "PER_TRIP", durationHours: 1 })).toThrow();
    expect(() => calculateTransportAddOnPrice({ unitPrice: 10, pricingModel: "PER_HOUR", durationHours: 0 })).toThrow();
  });
  it("requires a location detail unless EgyptTour is asked to choose", () => {
    expect(() => validateTransferLocation("HOTEL", "")).toThrow();
    expect(() => validateTransferLocation("EGYPTTOUR_SELECTS", null)).not.toThrow();
    expect(() => validateTransferLocation("AIRPORT", "Cairo International Airport · Terminal 3")).not.toThrow();
  });
});

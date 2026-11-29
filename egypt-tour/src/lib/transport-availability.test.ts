import { describe, expect, it } from "vitest";
import { cairoDateKeysInRange, transportAvailabilityFailure, vehicleAvailabilityFailure } from "@/lib/transport-availability";
describe("driver and vehicle availability", () => {
  it("uses Cairo-local dates across midnight UTC", () => {
    expect(cairoDateKeysInRange(new Date("2026-12-01T21:30:00.000Z"), new Date("2026-12-02T00:30:00.000Z"))).toEqual(["2026-12-01","2026-12-02"]);
  });
  it("requires the driver to work on every requested day", () => {
    const start = new Date("2026-12-01T08:00:00.000Z"), end = new Date("2026-12-03T08:00:00.000Z");
    expect(transportAvailabilityFailure([0,1,2,3,4,5,6], [], start, end, "driver")).toBeNull();
    expect(transportAvailabilityFailure([2], [], start, end, "driver")).toContain("does not work");
    expect(transportAvailabilityFailure([0,1,2,3,4,5,6], ["2026-12-02"], start, end, "driver")).toContain("blocked");
  });
  it("rejects blocked vehicle dates", () => {
    const start = new Date("2026-12-01T08:00:00.000Z"), end = new Date("2026-12-02T08:00:00.000Z");
    expect(vehicleAvailabilityFailure([], start, end)).toBeNull();
    expect(vehicleAvailabilityFailure(["2026-12-02"], start, end)).toContain("unavailable");
  });
});

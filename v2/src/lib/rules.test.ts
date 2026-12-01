import { reservingBookingStatuses } from "./rules";
import { describe, expect, it } from "vitest";
import { availabilityFailure, calculatePrices, dateList, dayCount } from "@/lib/rules";

describe("whole-day booking rules", () => {
  it("counts both endpoints, including leap days", () => {
    expect(dayCount(new Date("2028-02-28T00:00:00Z"), new Date("2028-03-01T00:00:00Z"))).toBe(3);
    expect(dayCount(new Date("2028-02-28T00:00:00Z"), new Date("2028-02-28T00:00:00Z"))).toBe(1);
  });

  it("maps Sunday to zero and includes the final day", () => {
    const days = dateList(new Date("2026-11-15T00:00:00Z"), new Date("2026-11-17T00:00:00Z"));
    expect(days.map((day) => day.getUTCDay())).toEqual([0, 1, 2]);
  });

  it("requires every requested weekday and rejects a blocked date", () => {
    const start = new Date("2026-11-15T00:00:00Z"); const end = new Date("2026-11-17T00:00:00Z");
    expect(availabilityFailure([0, 1, 2], [], start, end)).toBeNull();
    expect(availabilityFailure([0, 2], [], start, end)).toContain("does not work");
    expect(availabilityFailure([0, 1, 2], ["2026-11-16"], start, end)).toContain("blocked date");
  });

  it("uses decimal arithmetic, inclusive guide days, and a fixed tour price", () => {
    const p = calculatePrices("80.25", "95.10", 3);
    expect(p.guidePrice.toFixed(2)).toBe("240.75");
    expect(p.tourPrice.toFixed(2)).toBe("95.10");
    expect(p.estimatedPrice.toFixed(2)).toBe("335.85");
  });
});

it("treats only pending and confirmed legacy bookings as reservations", () => {
  expect(reservingBookingStatuses).toEqual(["PENDING_AGENCY", "CONFIRMED"]);
});

import { describe, expect, it } from "vitest";
import { cairoDateString, cairoDateTimeFromIso, dateFromIso, dateOnly, isAfterCairoDate, isBeforeCairoDate } from "@/lib/dates";

describe("Cairo business dates", () => {
  it("changes the business date at Cairo midnight, not UTC midnight", () => {
    expect(cairoDateString(new Date("2026-11-26T21:59:59.000Z"))).toBe("2026-11-26");
    expect(cairoDateString(new Date("2026-11-26T22:00:00.000Z"))).toBe("2026-11-27");
  });

  it("preserves database DATE values without a timezone shift", () => {
    expect(dateOnly(dateFromIso("2026-11-27"))).toBe("2026-11-27");
  });

  it("converts transfer pickup times from Cairo wall-clock time with seasonal offsets", () => {
    expect(cairoDateTimeFromIso("2026-01-15", "12:30").toISOString()).toBe("2026-01-15T10:30:00.000Z");
    expect(cairoDateTimeFromIso("2026-07-15", "12:30").toISOString()).toBe("2026-07-15T09:30:00.000Z");
  });

  it("compares cancellation and completion deadlines against Cairo date", () => {
    const now = new Date("2026-11-26T22:00:00.000Z");
    expect(isBeforeCairoDate("2026-11-27", now)).toBe(false);
    expect(isAfterCairoDate("2026-11-26", now)).toBe(false);
    expect(isBeforeCairoDate("2026-11-26", now)).toBe(true);
    expect(isAfterCairoDate("2026-11-28", now)).toBe(true);
  });
});

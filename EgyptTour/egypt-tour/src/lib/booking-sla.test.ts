import { describe, expect, it } from "vitest";
import { BOOKING_RESPONSE_WINDOW_MS, isResponseDeadlinePassed, responseDeadlineFrom } from "@/lib/booking-sla";
describe("24-hour provider response window", () => {
  it("sets the deadline exactly 24 hours after request creation", () => {
    const createdAt = new Date("2026-11-29T10:30:00.000Z");
    expect(responseDeadlineFrom(createdAt).toISOString()).toBe("2026-11-30T10:30:00.000Z");
    expect(BOOKING_RESPONSE_WINDOW_MS).toBe(86_400_000);
  });
  it("expires at the deadline, not before", () => {
    const deadline = new Date("2026-11-30T10:30:00.000Z");
    expect(isResponseDeadlinePassed(deadline, new Date("2026-11-30T10:29:59.999Z"))).toBe(false);
    expect(isResponseDeadlinePassed(deadline, deadline)).toBe(true);
  });
});

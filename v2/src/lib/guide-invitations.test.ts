import { describe, expect, it } from "vitest";
import { getGuideInvitationAcceptanceError, isPristineGuideProfile } from "@/lib/guide-invitations";

const now = new Date("2030-01-01T12:00:00.000Z");
const valid = {
  invitationEmail: "Guide@Example.com",
  sessionEmail: "guide@example.com",
  expiresAt: new Date("2030-01-08T12:00:00.000Z"),
  acceptedAt: null,
  guideUserId: null,
  guideAgencyId: null,
  invitationAgencyId: "agency-1",
  userId: "user-1",
  accountType: "GUIDE",
};

describe("guide invitation acceptance", () => {
  it("accepts a valid invitation for the matching guide account", () => {
    expect(getGuideInvitationAcceptanceError(valid, now)).toBeNull();
  });

  it("rejects replayed and expired invitations", () => {
    expect(getGuideInvitationAcceptanceError({ ...valid, acceptedAt: now }, now)).toMatch(/already been used/);
    expect(getGuideInvitationAcceptanceError({ ...valid, expiresAt: now }, now)).toMatch(/expired/);
  });

  it("requires the invited email and a guide account", () => {
    expect(getGuideInvitationAcceptanceError({ ...valid, sessionEmail: "someone@example.com" }, now)).toMatch(/email address/);
    expect(getGuideInvitationAcceptanceError({ ...valid, accountType: "TOURIST" }, now)).toMatch(/tour guide account/);
  });

  it("does not let an invitation hijack a linked profile or move it between agencies", () => {
    expect(getGuideInvitationAcceptanceError({ ...valid, guideUserId: "other-user" }, now)).toMatch(/already linked/);
    expect(getGuideInvitationAcceptanceError({ ...valid, guideAgencyId: "agency-2" }, now)).toMatch(/another agency/);
  });
});

describe("pristine guide profile handoff", () => {
  const profile = {
    agencyId: null, status: "PENDING", bio: "", yearsExperience: 0, languages: [], cities: [], pricePerDay: "0.00",
    counts: { documents: 0, workingDays: 0, blockedDates: 0, bookings: 0, suggestions: 0, favorites: 0, invitations: 0, transportBookings: 0, transportOfferings: 0, vehicles: 0 },
  };

  it("allows replacing only the untouched profile created during guide signup", () => {
    expect(isPristineGuideProfile(profile)).toBe(true);
    expect(isPristineGuideProfile({ ...profile, bio: "I am an Egyptologist" })).toBe(false);
    expect(isPristineGuideProfile({ ...profile, counts: { ...profile.counts, bookings: 1 } })).toBe(false);
    expect(isPristineGuideProfile({ ...profile, counts: { ...profile.counts, transportOfferings: 1 } })).toBe(false);
    expect(isPristineGuideProfile({ ...profile, agencyId: "agency-1" })).toBe(false);
  });
});

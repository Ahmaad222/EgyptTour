import { describe, expect, it } from "vitest";
import { canEditGuideRate, canManageGuideProfile } from "@/lib/guide-access";

describe("guide profile access", () => {
  const agencyGuide = { agencyId: "agency-a", userId: "guide-user" };

  it("allows Super Admins, agency members and the linked guide account", () => {
    expect(canManageGuideProfile({ id: "admin", platformRole: "SUPER_ADMIN", memberships: [] }, agencyGuide)).toBe(true);
    expect(canManageGuideProfile({ id: "owner", platformRole: "USER", memberships: [{ agencyId: "agency-a" }] }, agencyGuide)).toBe(true);
    expect(canManageGuideProfile({ id: "guide-user", platformRole: "USER", memberships: [] }, agencyGuide)).toBe(true);
  });

  it("does not allow another guide or an unrelated agency to access the profile", () => {
    expect(canManageGuideProfile({ id: "other-guide", platformRole: "USER", memberships: [] }, agencyGuide)).toBe(false);
    expect(canManageGuideProfile({ id: "other-owner", platformRole: "USER", memberships: [{ agencyId: "agency-b" }] }, agencyGuide)).toBe(false);
  });

  it("keeps agency-managed guide fees under agency control", () => {
    expect(canEditGuideRate({ isAdmin: false, isAgencyMember: false, providerType: "AGENCY" })).toBe(false);
    expect(canEditGuideRate({ isAdmin: false, isAgencyMember: true, providerType: "AGENCY" })).toBe(true);
  });

  it("lets an independent guide provider manage their own commercial fee", () => {
    expect(canEditGuideRate({ isAdmin: false, isAgencyMember: false, providerType: "INDEPENDENT_GUIDE" })).toBe(true);
    expect(canEditGuideRate({ isAdmin: true, isAgencyMember: false, providerType: "AGENCY" })).toBe(true);
  });
});

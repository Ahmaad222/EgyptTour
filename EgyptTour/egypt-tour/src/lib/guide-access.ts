export type GuideProviderType = "AGENCY" | "INDEPENDENT_GUIDE" | "TRANSPORT_PROVIDER";

export type GuideAccessSession = {
  id: string;
  platformRole: string;
  memberships: { agencyId: string }[];
};

export type GuideAccessTarget = {
  agencyId: string;
  userId: string | null;
};

export function canManageGuideProfile(session: GuideAccessSession, guide: GuideAccessTarget) {
  return session.platformRole === "SUPER_ADMIN"
    || session.memberships.some((membership) => membership.agencyId === guide.agencyId)
    || guide.userId === session.id;
}

export function canEditGuideRate(input: {
  isAdmin: boolean;
  isAgencyMember: boolean;
  providerType: GuideProviderType;
}) {
  return input.isAdmin || input.isAgencyMember || input.providerType === "INDEPENDENT_GUIDE";
}

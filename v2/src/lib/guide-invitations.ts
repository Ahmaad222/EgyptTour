export type GuideInvitationAcceptanceInput = {
  invitationEmail: string;
  sessionEmail: string;
  expiresAt: Date;
  acceptedAt: Date | null;
  guideUserId: string | null;
  guideAgencyId: string | null;
  invitationAgencyId: string;
  userId: string;
  accountType: string;
};

export function getGuideInvitationAcceptanceError(
  input: GuideInvitationAcceptanceInput,
  now = new Date(),
): string | null {
  if (input.acceptedAt) return "This invitation has already been used.";
  if (input.expiresAt <= now) return "This invitation has expired.";
  if (input.invitationEmail.trim().toLowerCase() !== input.sessionEmail.trim().toLowerCase()) {
    return "Sign in using the email address that received this invitation.";
  }
  if (input.accountType !== "GUIDE") return "Sign in with a tour guide account to accept this invitation.";
  if (input.guideUserId && input.guideUserId !== input.userId) {
    return "This guide profile is already linked to another account.";
  }
  if (input.guideAgencyId && input.guideAgencyId !== input.invitationAgencyId) {
    return "This guide profile is already assigned to another agency.";
  }
  return null;
}

export type GuideProfilePristineInput = {
  agencyId: string | null;
  status: string;
  bio: string;
  yearsExperience: number;
  languages: string[];
  cities: string[];
  pricePerDay: string | number;
  counts: { documents: number; workingDays: number; blockedDates: number; bookings: number; suggestions: number; favorites: number; invitations: number; transportBookings: number; transportOfferings: number; vehicles: number };
};

export function isPristineGuideProfile(profile: GuideProfilePristineInput): boolean {
  const hasRelations = Object.values(profile.counts).some((count) => count > 0);
  return !profile.agencyId
    && profile.status === "PENDING"
    && !profile.bio.trim()
    && profile.yearsExperience === 0
    && profile.languages.length === 0
    && profile.cities.length === 0
    && Number(profile.pricePerDay) === 0
    && !hasRelations;
}

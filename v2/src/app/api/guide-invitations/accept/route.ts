import { NextResponse } from "next/server";
import { z } from "zod";
import { getSession, hashToken } from "@/lib/auth";
import { ownedGuide } from "@/lib/guide-ownership";
import { prisma } from "@/lib/prisma";
import { errorResponse } from "@/lib/http";
import { assertSameOrigin, rateLimit } from "@/lib/security";
import { getGuideInvitationAcceptanceError, isPristineGuideProfile } from "@/lib/guide-invitations";

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    const session = await getSession();
    if (!session) return NextResponse.json({ error: "Sign in with your tour guide account before accepting this invitation." }, { status: 401 });

    const { token } = z.object({ token: z.string().min(20).max(256) }).parse(await request.json());
    const limited = rateLimit(request, "guide-invitation-accept", 5, 15 * 60_000, session.id);
    if (limited) return limited;

    const tokenHash = hashToken(token);
    const invitation = await prisma.guideInvitation.findUnique({
      where: { tokenHash },
      include: { guide: true, agency: { select: { name: true } } },
    });
    if (!invitation) return NextResponse.json({ error: "This invitation is invalid or no longer available." }, { status: 400 });

    const validationError = getGuideInvitationAcceptanceError({
      invitationEmail: invitation.email,
      sessionEmail: session.email,
      expiresAt: invitation.expiresAt,
      acceptedAt: invitation.acceptedAt,
      guideUserId: invitation.guide.userId,
      guideAgencyId: invitation.guide.agencyId,
      invitationAgencyId: invitation.agencyId,
      userId: session.id,
      accountType: session.accountType,
    });
    if (validationError) return NextResponse.json({ error: validationError }, { status: 409 });

    try {
      await prisma.$transaction(async (tx) => {
        const claimed = await tx.guideInvitation.updateMany({
          where: { id: invitation.id, tokenHash, email: session.email, acceptedAt: null, expiresAt: { gt: new Date() } },
          data: { acceptedAt: new Date(), acceptedByUserId: session.id },
        });
        if (claimed.count !== 1) throw new Error("INVITATION_CLAIM_FAILED");

        const existingProfile = await ownedGuide(tx, session.id);
        if (existingProfile && existingProfile.id !== invitation.guideId) {
          await tx.$queryRaw`SELECT "id" FROM "GuideProfile" WHERE "id" = ${existingProfile.id} FOR UPDATE`;
          const profile = await tx.guideProfile.findUnique({
            where: { id: existingProfile.id },
            include: { _count: { select: { documents: true, workingDays: true, blockedDates: true, bookings: true, suggestions: true, favorites: true, invitations: true } } },
          });
          if (!profile) throw new Error("GUIDE_PROFILE_NOT_EMPTY");
          const transportRelations = await tx.$queryRaw<Array<{ transportBookings: bigint; transportOfferings: bigint; vehicles: bigint }>>`
            SELECT
              (SELECT COUNT(*) FROM "TransportBooking" WHERE "guideId" = ${profile.id})::bigint AS "transportBookings",
              (SELECT COUNT(*) FROM "TransportOffering" WHERE "guideId" = ${profile.id})::bigint AS "transportOfferings",
              (SELECT COUNT(*) FROM "Vehicle" WHERE "guideId" = ${profile.id})::bigint AS "vehicles"
          `;
          const pristine = isPristineGuideProfile({
            agencyId: profile.agencyId,
            status: profile.status,
            bio: profile.bio,
            yearsExperience: profile.yearsExperience,
            languages: profile.languages,
            cities: profile.cities,
            pricePerDay: profile.pricePerDay.toString(),
            counts: {
              ...profile._count,
              transportBookings: Number(transportRelations[0]?.transportBookings || 0),
              transportOfferings: Number(transportRelations[0]?.transportOfferings || 0),
              vehicles: Number(transportRelations[0]?.vehicles || 0),
            },
          });
          if (!pristine) throw new Error("GUIDE_PROFILE_NOT_EMPTY");
          await tx.guideProfile.delete({ where: { id: profile.id } });
        }

        const linked = await tx.guideProfile.updateMany({
          where: {
            id: invitation.guideId,
            OR: [{ userId: null }, { userId: session.id }],
            AND: [{ OR: [{ agencyId: null }, { agencyId: invitation.agencyId }] }],
          },
          data: { userId: session.id, agencyId: invitation.agencyId },
        });
        if (linked.count !== 1) throw new Error("GUIDE_PROFILE_UNAVAILABLE");
      }, { isolationLevel: "Serializable" });
    } catch (linkError) {
      const reason = linkError instanceof Error ? linkError.message : "";
      if (reason.startsWith("Conflict:")) return errorResponse(linkError);
      if (reason === "GUIDE_PROFILE_NOT_EMPTY") {
        return NextResponse.json({ error: "Your account already has a guide profile with saved details. Contact the platform administrator to link it safely." }, { status: 409 });
      }
      console.error("[guide-invitations] Invitation acceptance transaction rolled back.", linkError);
      return NextResponse.json({ error: "This invitation has already been used or the guide profile is no longer available." }, { status: 409 });
    }

    return NextResponse.json({ ok: true, message: `Your guide profile is now linked to ${invitation.agency.name}.` });
  } catch (error) {
    return errorResponse(error);
  }
}

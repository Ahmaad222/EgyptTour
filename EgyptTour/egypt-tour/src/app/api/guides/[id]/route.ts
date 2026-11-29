import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getSession, ensureVerified } from "@/lib/auth";
import { errorResponse } from "@/lib/http";
import { assertSameOrigin } from "@/lib/security";
import { canEditGuideRate, canManageGuideProfile } from "@/lib/guide-access";
export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    assertSameOrigin(request);
    const session = await getSession(); if (!session) throw new Error("Unauthorized"); ensureVerified(session);
    const { id } = await context.params;
    const guide = await prisma.guideProfile.findUnique({ where: { id }, include: { agency: true } }); if (!guide) throw new Error("Not found");
    const admin = session.platformRole === "SUPER_ADMIN";
    const agencyMember = session.memberships.some((m) => m.agencyId === guide.agencyId);
    const linkedGuide = guide.userId === session.id;
    if (!canManageGuideProfile(session, guide)) throw new Error("Forbidden");
    const data = z.object({ name: z.string().min(2), bio: z.string().min(10), yearsExperience: z.coerce.number().int().min(0).max(70), languages: z.array(z.string().min(2)).min(1), cities: z.array(z.string().min(2)).min(1), pricePerDay: z.coerce.number().nonnegative().optional(), currency: z.literal("USD").optional() }).parse(await request.json());
    if (!canEditGuideRate({ isAdmin: admin, isAgencyMember: agencyMember, providerType: guide.agency.providerType }) && data.pricePerDay !== undefined) throw new Error("Your agency controls the commercial guide fee. Contact the agency owner to change it.");
    if ((admin || agencyMember || guide.agency.providerType === "INDEPENDENT_GUIDE") && data.pricePerDay === undefined) {
      // Keep the existing commercial rate when the editor changes profile text only.
    }
    const updated = await prisma.$transaction(async (tx) => {
      const result = await tx.guideProfile.update({ where: { id }, data: { ...data, status: admin ? guide.status : "PENDING" } });
      await tx.auditLog.create({ data: { actorUserId: session.id, action: admin ? "ADMIN_GUIDE_PROFILE_UPDATED" : linkedGuide && !agencyMember ? "GUIDE_SELF_PROFILE_UPDATED" : "AGENCY_GUIDE_PROFILE_UPDATED", entityType: "GuideProfile", entityId: id, agencyId: guide.agencyId } });
      return result;
    });
    return NextResponse.json({ guide: updated });
  } catch (error) { return errorResponse(error); }
}

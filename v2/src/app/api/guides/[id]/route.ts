import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getSession, ensureVerified } from "@/lib/auth";
import { errorResponse } from "@/lib/http";
import { assertSameOrigin } from "@/lib/security";
export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    assertSameOrigin(request);
    const session = await getSession(); if (!session) throw new Error("Unauthorized"); ensureVerified(session);
    const { id } = await context.params;
    const guide = await prisma.guideProfile.findUnique({ where: { id } }); if (!guide) throw new Error("Not found");
    if (session.platformRole !== "SUPER_ADMIN" && !session.memberships.some((m) => m.agencyId === guide.agencyId)) throw new Error("Forbidden");
    const data = z.object({ name: z.string().min(2), bio: z.string().min(10), yearsExperience: z.coerce.number().int().min(0).max(70), languages: z.array(z.string().min(2)).min(1), cities: z.array(z.string().min(2)).min(1), pricePerDay: z.coerce.number().nonnegative(), currency: z.literal("USD") }).parse(await request.json());
    const updated = await prisma.$transaction(async (tx) => {
      const result = await tx.guideProfile.update({ where: { id }, data: { ...data, status: session.platformRole === "SUPER_ADMIN" ? guide.status : "PENDING" } });
      await tx.auditLog.create({ data: { actorUserId: session.id, action: session.platformRole === "SUPER_ADMIN" ? "ADMIN_GUIDE_PROFILE_UPDATED" : "AGENCY_GUIDE_PROFILE_UPDATED", entityType: "GuideProfile", entityId: id, agencyId: guide.agencyId } });
      return result;
    });
    return NextResponse.json({ guide: updated });
  } catch (error) { return errorResponse(error); }
}

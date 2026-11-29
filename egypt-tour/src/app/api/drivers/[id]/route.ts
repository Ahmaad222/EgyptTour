import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getSession, ensureVerified } from "@/lib/auth";
import { errorResponse } from "@/lib/http";
import { assertSameOrigin } from "@/lib/security";

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    assertSameOrigin(request);
    const session = await getSession();
    if (!session) throw new Error("Unauthorized");
    ensureVerified(session);
    const { id } = await context.params;
    const driver = await prisma.driverProfile.findUnique({ where: { id } });
    if (!driver) throw new Error("Not found");
    const admin = session.platformRole === "SUPER_ADMIN";
    const member = session.memberships.some((item) => item.agencyId === driver.agencyId && ["OWNER", "STAFF"].includes(item.role));
    const self = driver.userId === session.id;
    if (!admin && !member && !self) throw new Error("Forbidden");
    const data = z.object({
      name: z.string().trim().min(2).max(100),
      bio: z.string().trim().min(20).max(2000),
      yearsExperience: z.coerce.number().int().min(0).max(70),
      licenseNumber: z.string().trim().min(3).max(100),
      languages: z.array(z.string().trim().min(2)).min(1).max(12),
      cities: z.array(z.string().trim().min(2)).min(1).max(20),
    }).parse(await request.json());
    const updated = await prisma.$transaction(async (tx) => {
      const result = await tx.driverProfile.update({
        where: { id },
        data: { ...data, languages: [...new Set(data.languages)], cities: [...new Set(data.cities)], status: admin ? driver.status : "PENDING" },
      });
      await tx.auditLog.create({ data: { actorUserId: session.id, action: admin ? "ADMIN_DRIVER_UPDATED" : self && !member ? "DRIVER_SELF_PROFILE_UPDATED" : "PROVIDER_DRIVER_UPDATED", entityType: "DriverProfile", entityId: id, agencyId: driver.agencyId } });
      return result;
    });
    return NextResponse.json({ driver: updated });
  } catch (error) {
    return errorResponse(error);
  }
}

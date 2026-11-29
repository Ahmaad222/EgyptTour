import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getSession, ensureVerified } from "@/lib/auth";
import { errorResponse } from "@/lib/http";
import { assertSameOrigin } from "@/lib/security";

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    const session = await getSession();
    if (!session) throw new Error("Unauthorized");
    ensureVerified(session);
    const data = z.object({
      agencyId: z.string().min(1),
      name: z.string().trim().min(2).max(100),
      bio: z.string().trim().min(20).max(2000),
      yearsExperience: z.coerce.number().int().min(0).max(70),
      licenseNumber: z.string().trim().min(3).max(100),
      languages: z.array(z.string().trim().min(2)).min(1).max(12),
      cities: z.array(z.string().trim().min(2)).min(1).max(20),
    }).parse(await request.json());
    const membership = session.memberships.find((member) => member.agencyId === data.agencyId);
    if (session.platformRole !== "SUPER_ADMIN" && (!membership || !["OWNER", "STAFF"].includes(membership.role))) throw new Error("Forbidden");
    const driver = await prisma.$transaction(async (tx) => {
      const created = await tx.driverProfile.create({
        data: {
          agencyId: data.agencyId,
          name: data.name,
          bio: data.bio,
          yearsExperience: data.yearsExperience,
          licenseNumber: data.licenseNumber,
          languages: [...new Set(data.languages)],
          cities: [...new Set(data.cities)],
          status: "PENDING",
          workingDays: { createMany: { data: [0, 1, 2, 3, 4, 5, 6].map((weekday) => ({ weekday })) } },
        },
      });
      await tx.auditLog.create({ data: { actorUserId: session.id, action: "AGENCY_DRIVER_CREATED", entityType: "DriverProfile", entityId: created.id, agencyId: data.agencyId } });
      return created;
    });
    return NextResponse.json({ driver }, { status: 201 });
  } catch (error) {
    return errorResponse(error);
  }
}

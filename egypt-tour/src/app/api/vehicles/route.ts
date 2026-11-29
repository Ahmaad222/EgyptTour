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
      driverId: z.string().optional().nullable(),
      guideId: z.string().optional().nullable(),
      type: z.enum(["SEDAN", "SUV", "VAN", "MINIBUS", "BUS", "LUXURY"]),
      make: z.string().trim().min(2).max(60),
      model: z.string().trim().min(1).max(60),
      year: z.coerce.number().int().min(1990).max(2035).optional(),
      color: z.string().trim().max(40).optional(),
      passengerCapacity: z.coerce.number().int().min(1).max(100),
      luggageCapacity: z.coerce.number().int().min(0).max(100),
      amenities: z.array(z.string().trim().min(2)).max(20).default([]),
      description: z.string().trim().max(1000).optional(),
    }).superRefine((value, ctx) => {
      if (Boolean(value.driverId) === Boolean(value.guideId)) ctx.addIssue({ code: "custom", message: "A vehicle must be assigned to exactly one driver or guide." });
    }).parse(await request.json());
    const member = session.memberships.some((item) => item.agencyId === data.agencyId && ["OWNER", "STAFF"].includes(item.role));
    const [driver, guide] = await Promise.all([
      data.driverId ? prisma.driverProfile.findUnique({ where: { id: data.driverId } }) : null,
      data.guideId ? prisma.guideProfile.findUnique({ where: { id: data.guideId } }) : null,
    ]);
    const admin = session.platformRole === "SUPER_ADMIN";
    if (!admin && !member && !driver && !guide) throw new Error("Forbidden");
    if ((driver && driver.agencyId !== data.agencyId) || (guide && guide.agencyId !== data.agencyId) || (!driver && !guide)) throw new Error("The selected driver or guide does not belong to this provider.");
    if (!admin && !member && data.driverId && driver?.userId !== session.id) throw new Error("You can only register a vehicle for your own driver profile.");
    if (!admin && !member && data.guideId && guide?.userId !== session.id) throw new Error("You can only register a vehicle for your own guide profile.");
    const vehicle = await prisma.$transaction(async (tx) => {
      const created = await tx.vehicle.create({
        data: {
          agencyId: data.agencyId,
          driverId: data.driverId || null,
          guideId: data.guideId || null,
          type: data.type,
          make: data.make,
          model: data.model,
          year: data.year,
          color: data.color,
          passengerCapacity: data.passengerCapacity,
          luggageCapacity: data.luggageCapacity,
          amenities: [...new Set(data.amenities)],
          description: data.description,
          status: "PENDING",
        },
      });
      await tx.auditLog.create({ data: { actorUserId: session.id, action: "VEHICLE_CREATED", entityType: "Vehicle", entityId: created.id, agencyId: data.agencyId } });
      return created;
    });
    return NextResponse.json({ vehicle }, { status: 201 });
  } catch (error) {
    return errorResponse(error);
  }
}

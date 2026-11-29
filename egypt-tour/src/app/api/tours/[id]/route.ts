import { NextResponse } from "next/server";
import { z } from "zod";
import { getSession, ensureVerified } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { errorResponse } from "@/lib/http";
import { assertSameOrigin } from "@/lib/security";

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    assertSameOrigin(request);
    const session = await getSession();
    if (!session) throw new Error("Unauthorized");
    ensureVerified(session);
    const { id } = await context.params;
    const tour = await prisma.tour.findUnique({ where: { id } });
    if (!tour) throw new Error("Not found");
    if (session.platformRole !== "SUPER_ADMIN" && !session.memberships.some((member) => member.agencyId === tour.agencyId)) throw new Error("Forbidden");
    const data = z.object({
      name: z.string().min(2),
      description: z.string().min(5),
      nameAr: z.string().min(2).optional(),
      descriptionAr: z.string().min(5).optional(),
      city: z.string().min(2),
      kind: z.enum(["TOUR", "CRUISE"]),
      category: z.string().min(2).default("Culture & History"),
      price: z.coerce.number().positive(),
      pricingModel: z.enum(["PER_PERSON", "PER_GROUP"]).default("PER_GROUP"),
      duration: z.string().min(2),
      durationDays: z.coerce.number().int().min(1).max(60),
      maxPartySize: z.coerce.number().int().min(1).max(100).default(8),
      meetingPoint: z.string().max(300).optional(),
      included: z.array(z.string()).default([]),
      excluded: z.array(z.string()).default([]),
      cancellationPolicy: z.string().max(2000).optional(),
      isPrivate: z.literal(true).default(true),
      isActive: z.boolean(),
      currency: z.literal("USD"),
    }).parse(await request.json());
    const { nameAr, descriptionAr, ...tourData } = data;
    const updated = await prisma.$transaction(async (tx) => {
      const result = await tx.tour.update({ where: { id }, data: tourData });
      await tx.tourTranslation.upsert({
        where: { tourId_locale: { tourId: id, locale: "en" } },
        update: { name: data.name, description: data.description },
        create: { tourId: id, locale: "en", name: data.name, description: data.description },
      });
      if (nameAr && descriptionAr) {
        await tx.tourTranslation.upsert({
          where: { tourId_locale: { tourId: id, locale: "ar" } },
          update: { name: nameAr, description: descriptionAr },
          create: { tourId: id, locale: "ar", name: nameAr, description: descriptionAr },
        });
      }
      await tx.auditLog.create({ data: { actorUserId: session.id, action: session.platformRole === "SUPER_ADMIN" ? "ADMIN_TOUR_UPDATED" : "AGENCY_TOUR_UPDATED", entityType: "Tour", entityId: id, agencyId: tour.agencyId } });
      return result;
    });
    return NextResponse.json({ tour: updated });
  } catch (error) { return errorResponse(error); }
}

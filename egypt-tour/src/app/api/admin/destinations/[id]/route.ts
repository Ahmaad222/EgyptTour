import { NextResponse } from "next/server";
import { z } from "zod";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { errorResponse, slugify } from "@/lib/http";
import { assertSameOrigin } from "@/lib/security";

const input = z.object({
  slug: z.string().optional(),
  city: z.string().min(2),
  region: z.string().min(2),
  name: z.string().min(2),
  description: z.string().min(10),
  nameAr: z.string().min(2),
  descriptionAr: z.string().min(10),
  tagline: z.string().optional(),
  taglineAr: z.string().optional(),
  highlights: z.array(z.string()).default([]),
  highlightsAr: z.array(z.string()).default([]),
  bestTimeToVisit: z.string().optional(),
  bestTimeToVisitAr: z.string().optional(),
  suggestedStay: z.string().optional(),
  suggestedStayAr: z.string().optional(),
  visitTips: z.array(z.string()).default([]),
  visitTipsAr: z.array(z.string()).default([]),
  isFeatured: z.boolean().default(false),
  isActive: z.boolean().default(true),
  sortOrder: z.coerce.number().int().default(0),
});

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    assertSameOrigin(request);
    const session = await getSession();
    if (!session) throw new Error("Unauthorized");
    if (session.platformRole !== "SUPER_ADMIN") throw new Error("Forbidden");
    const { id } = await context.params;
    const data = input.parse(await request.json());
    const existing = await prisma.destination.findUnique({ where: { id }, include: { translations: true } });
    if (!existing) throw new Error("Not found");
    const slug = slugify(data.slug || existing.slug);
    const destination = await prisma.$transaction(async (tx) => {
      const updated = await tx.destination.update({
        where: { id },
        data: {
          slug, city: data.city, region: data.region, name: data.name, description: data.description,
          isFeatured: data.isFeatured, isActive: data.isActive, sortOrder: data.sortOrder,
          translations: {
            upsert: [
              {
                where: { destinationId_locale: { destinationId: id, locale: "en" } },
                update: { name: data.name, tagline: data.tagline, description: data.description, highlights: data.highlights, bestTimeToVisit: data.bestTimeToVisit, suggestedStay: data.suggestedStay, visitTips: data.visitTips },
                create: { locale: "en", name: data.name, tagline: data.tagline, description: data.description, highlights: data.highlights, bestTimeToVisit: data.bestTimeToVisit, suggestedStay: data.suggestedStay, visitTips: data.visitTips },
              },
              {
                where: { destinationId_locale: { destinationId: id, locale: "ar" } },
                update: { name: data.nameAr, tagline: data.taglineAr, description: data.descriptionAr, highlights: data.highlightsAr, bestTimeToVisit: data.bestTimeToVisitAr, suggestedStay: data.suggestedStayAr, visitTips: data.visitTipsAr },
                create: { locale: "ar", name: data.nameAr, tagline: data.taglineAr, description: data.descriptionAr, highlights: data.highlightsAr, bestTimeToVisit: data.bestTimeToVisitAr, suggestedStay: data.suggestedStayAr, visitTips: data.visitTipsAr },
              },
            ],
          },
        },
        include: { translations: true },
      });
      await tx.auditLog.create({ data: { actorUserId: session.id, action: data.isActive ? "ADMIN_DESTINATION_UPDATED" : "ADMIN_DESTINATION_ARCHIVED", entityType: "Destination", entityId: id, metadata: { slug, isFeatured: data.isFeatured, isActive: data.isActive } } });
      return updated;
    });
    return NextResponse.json({ destination });
  } catch (error) { return errorResponse(error); }
}

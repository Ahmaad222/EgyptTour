import { NextResponse } from "next/server";
import { z } from "zod";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { errorResponse, slugify } from "@/lib/http";
import { assertSameOrigin } from "@/lib/security";

const destinationInput = z.object({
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

async function requireAdmin() {
  const session = await getSession();
  if (!session) throw new Error("Unauthorized");
  if (session.platformRole !== "SUPER_ADMIN") throw new Error("Forbidden");
  return session;
}

export async function GET() {
  try {
    await requireAdmin();
    const destinations = await prisma.destination.findMany({
      include: { translations: true },
      orderBy: [{ region: "asc" }, { sortOrder: "asc" }, { name: "asc" }],
    });
    return NextResponse.json({ destinations });
  } catch (error) { return errorResponse(error); }
}

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    const session = await requireAdmin();
    const data = destinationInput.parse(await request.json());
    const slug = slugify(data.slug || data.name);
    if (!slug) throw new Error("A valid English destination slug is required.");
    const destination = await prisma.$transaction(async (tx) => {
      const created = await tx.destination.create({
        data: {
          slug, city: data.city, region: data.region, name: data.name, description: data.description,
          isFeatured: data.isFeatured, isActive: data.isActive, sortOrder: data.sortOrder,
          translations: { create: [
            { locale: "en", name: data.name, tagline: data.tagline, description: data.description, highlights: data.highlights, bestTimeToVisit: data.bestTimeToVisit, suggestedStay: data.suggestedStay, visitTips: data.visitTips },
            { locale: "ar", name: data.nameAr, tagline: data.taglineAr, description: data.descriptionAr, highlights: data.highlightsAr, bestTimeToVisit: data.bestTimeToVisitAr, suggestedStay: data.suggestedStayAr, visitTips: data.visitTipsAr },
          ] },
        },
        include: { translations: true },
      });
      await tx.auditLog.create({ data: { actorUserId: session.id, action: "ADMIN_DESTINATION_CREATED", entityType: "Destination", entityId: created.id, metadata: { slug } } });
      return created;
    });
    return NextResponse.json({ destination }, { status: 201 });
  } catch (error) { return errorResponse(error); }
}

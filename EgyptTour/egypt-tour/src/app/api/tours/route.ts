import { NextResponse } from "next/server";
import { Prisma, TourPricingModel } from "@prisma/client";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getSession, ensureVerified } from "@/lib/auth";
import { errorResponse, slugify } from "@/lib/http";
import { assertSameOrigin } from "@/lib/security";

export async function GET(request: Request) {
  try {
    const params = new URL(request.url).searchParams;
    const city = params.get("city");
    const category = params.get("category");
    const language = params.get("language");
    const duration = params.get("duration");
    const pricingModel = params.get("pricingModel");
    const people = Number(params.get("people") || 0);
    const minPrice = Number(params.get("minPrice") || 0);
    const maxPrice = Number(params.get("maxPrice") || 0);
    const sort = params.get("sort") || "recommended";
    const where: Prisma.TourWhereInput = {
      isActive: true,
      isPrivate: true,
      agency: { status: "APPROVED", ...(language ? { guides: { some: { status: "APPROVED", languages: { has: language } } } } : {}) },
      ...(city ? { city } : {}),
      ...(category ? { category } : {}),
      ...(people > 0 ? { maxPartySize: { gte: Math.min(100, people) } } : {}),
      ...(pricingModel === "PER_PERSON" || pricingModel === "PER_GROUP" ? { pricingModel: pricingModel as TourPricingModel } : {}),
      ...(minPrice > 0 || maxPrice > 0 ? { price: { ...(minPrice > 0 ? { gte: minPrice } : {}), ...(maxPrice > 0 ? { lte: maxPrice } : {}) } } : {}),
    };
    const orderBy: Prisma.TourOrderByWithRelationInput[] = sort === "price-low"
      ? [{ price: "asc" }, { name: "asc" }]
      : sort === "price-high"
        ? [{ price: "desc" }, { name: "asc" }]
        : sort === "duration"
          ? [{ durationDays: "asc" }, { name: "asc" }]
          : [{ city: "asc" }, { name: "asc" }];
    let tours = await prisma.tour.findMany({ where, include: { agency: { select: { id: true, name: true } }, translations: true }, orderBy });
    if (duration === "multi") tours = tours.filter((tour) => tour.durationDays > 1);
    if (duration === "half") tours = tours.filter((tour) => /half|½/i.test(tour.duration));
    if (duration === "short") tours = tours.filter((tour) => {
      const match = tour.duration.match(/(\d+(?:\.\d+)?)\s*h(?:ours?)?/i);
      return Boolean(match && Number(match[1]) <= 3);
    });
    if (duration === "full") tours = tours.filter((tour) => tour.durationDays === 1 && !/half|½|\bh(?:ours?)?\b/i.test(tour.duration));
    return NextResponse.json({ tours });
  } catch (error) { return errorResponse(error); }
}

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    const session = await getSession(); if (!session) throw new Error("Unauthorized"); ensureVerified(session);
    const data = z.object({
      agencyId: z.string().optional(),
      city: z.string().min(2),
      kind: z.enum(["TOUR", "CRUISE"]),
      name: z.string().min(2),
      description: z.string().min(5),
      nameAr: z.string().min(2).optional(),
      descriptionAr: z.string().min(5).optional(),
      category: z.string().min(2).default("Culture & History"),
      price: z.coerce.number().positive(),
      pricingModel: z.enum(["PER_PERSON", "PER_GROUP"]).default("PER_GROUP"),
      duration: z.string().min(2),
      durationDays: z.coerce.number().int().min(1).max(60).default(1),
      maxPartySize: z.coerce.number().int().min(1).max(100).default(8),
      meetingPoint: z.string().max(300).optional(),
      included: z.array(z.string()).default([]),
      excluded: z.array(z.string()).default([]),
      cancellationPolicy: z.string().max(2000).optional(),
      isPrivate: z.literal(true).default(true),
      currency: z.literal("USD").default("USD"),
    }).parse(await request.json());
    const { nameAr, descriptionAr, ...tourData } = data;
    const agencyId = data.agencyId; const member = session.memberships.find((m) => m.agencyId === agencyId);
    if (!agencyId || (session.platformRole !== "SUPER_ADMIN" && !member)) throw new Error("Forbidden");
    if (member && !["OWNER", "STAFF"].includes(member.role)) throw new Error("Forbidden");
    const tour = await prisma.$transaction(async (tx) => {
      const created = await tx.tour.create({
        data: {
          ...tourData, agencyId, slug: `${slugify(data.name)}-${Math.random().toString(36).slice(2, 6)}`,
          translations: { create: [
            { locale: "en", name: data.name, description: data.description },
            ...(nameAr && descriptionAr ? [{ locale: "ar", name: nameAr, description: descriptionAr }] : []),
          ] },
        },
      });
      await tx.auditLog.create({ data: { actorUserId: session.id, action: session.platformRole === "SUPER_ADMIN" ? "ADMIN_TOUR_CREATED" : "AGENCY_TOUR_CREATED", entityType: "Tour", entityId: created.id, agencyId } });
      return created;
    });
    return NextResponse.json({ tour }, { status: 201 });
  } catch (error) { return errorResponse(error); }
}

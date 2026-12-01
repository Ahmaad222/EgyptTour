import { NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getSession, ensureVerified } from "@/lib/auth";
import { assertSameOrigin } from "@/lib/security";
import { errorResponse } from "@/lib/http";

export async function GET(request: Request) {
  try {
    const guideId = new URL(request.url).searchParams.get("guideId");
    if (!guideId) throw new Error("A guide profile is required.");
    const reviews = await prisma.guideReview.findMany({
      where: { guideId, status: "APPROVED" },
      select: { id: true, rating: true, title: true, comment: true, createdAt: true, tourist: { select: { name: true } } },
      orderBy: { createdAt: "desc" }, take: 50,
    });
    const average = reviews.length ? reviews.reduce((sum, item) => sum + item.rating, 0) / reviews.length : null;
    return NextResponse.json({ reviews, average, count: reviews.length });
  } catch (error) { return errorResponse(error); }
}

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    const session = await getSession();
    if (!session) throw new Error("Unauthorized");
    ensureVerified(session);
    const input = z.object({
      bookingId: z.string().min(1), rating: z.coerce.number().int().min(1).max(5),
      title: z.string().trim().max(120).optional(), comment: z.string().trim().min(10).max(1500),
    }).parse(await request.json());
    const booking = await prisma.booking.findFirst({
      where: { id: input.bookingId, touristId: session.id, status: "COMPLETED" },
      select: { id: true, guideId: true },
    });
    if (!booking) throw new Error("Only the traveller who completed this booking can review its guide.");
    const review = await prisma.guideReview.create({
      data: { id: randomUUID(), bookingId: booking.id, touristId: session.id, guideId: booking.guideId, rating: input.rating, title: input.title || null, comment: input.comment, status: "PENDING" },
    });
    await prisma.auditLog.create({ data: { actorUserId: session.id, action: "GUIDE_REVIEW_SUBMITTED", entityType: "GuideReview", entityId: review.id } });
    return NextResponse.json({ review, message: "Thank you. Your review is awaiting moderation." }, { status: 201 });
  } catch (error) { return errorResponse(error); }
}

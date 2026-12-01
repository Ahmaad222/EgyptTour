import { NextResponse } from "next/server";
import { z } from "zod";
import { getSession } from "@/lib/auth";
import { ownedGuide, singleOwnedGuide } from "@/lib/guide-ownership";
import { prisma } from "@/lib/prisma";
import { errorResponse } from "@/lib/http";
import { assertSameOrigin } from "@/lib/security";

const guideSchema = z.object({
  name: z.string().trim().min(2).max(100).optional(),
  bio: z.string().trim().min(40).max(1200).optional(),
  yearsExperience: z.number().int().min(0).max(60).optional(),
  cities: z.array(z.string().trim().min(2).max(60)).max(20).optional(),
  pricePerDay: z.number().min(0).max(100000).optional(),
}).strict();

export async function GET() {
  try {
    const session = await getSession();
    if (!session) throw new Error("Unauthorized");
    if (session.accountType !== "GUIDE") throw new Error("This workspace is available to tour guides only.");
    const guide = singleOwnedGuide(await prisma.guideProfile.findMany({
      take: 2,
      where: { userId: session.id },
      include: {
        documents: { select: { id: true, type: true, fileName: true, createdAt: true }, orderBy: { createdAt: "desc" } },
        workingDays: { select: { weekday: true }, orderBy: { weekday: "asc" } },
        blockedDates: { select: { date: true, reason: true }, orderBy: { date: "asc" } },
        bookings: {
          include: {
            tourist: { select: { name: true, email: true } },
            tour: { select: { name: true } },
            agency: { select: { name: true } },
          },
          orderBy: { startDate: "asc" },
          take: 30,
        },
      },
    }));
    if (!guide) throw new Error("Your guide profile has not been created yet. Contact the platform team.");
    return NextResponse.json({ guide });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function PATCH(request: Request) {
  try {
    assertSameOrigin(request);
    const session = await getSession();
    if (!session) throw new Error("Unauthorized");
    if (session.accountType !== "GUIDE") throw new Error("This workspace is available to tour guides only.");
    const data = guideSchema.parse(await request.json());
    const owner = await ownedGuide(prisma, session.id);
    if (!owner) throw new Error("Guide profile not found.");
    const guide = await prisma.guideProfile.update({
      where: { id: owner.id, userId: session.id },
      data: {
        ...data,
        ...(data.pricePerDay !== undefined ? { pricePerDay: data.pricePerDay } : {}),
      },
      select: { id: true, status: true, name: true, bio: true, yearsExperience: true, cities: true, languages: true, pricePerDay: true },
    });
    return NextResponse.json({ guide, message: "Guide profile saved. Approval status is unchanged." });
  } catch (error) {
    return errorResponse(error);
  }
}

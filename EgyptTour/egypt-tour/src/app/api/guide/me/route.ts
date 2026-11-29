import { NextResponse } from "next/server";
import { getSession, ensureVerified } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { errorResponse } from "@/lib/http";

export async function GET() {
  try {
    const session = await getSession();
    if (!session) throw new Error("Unauthorized");
    ensureVerified(session);
    const guideProfiles = await prisma.guideProfile.findMany({
      where: { userId: session.id },
      include: {
        agency: { select: { id: true, name: true, status: true, providerType: true } },
        workingDays: { orderBy: { weekday: "asc" } },
        blockedDates: { orderBy: { date: "asc" } },
        vehicles: { include: { blockedDates: { orderBy: { date: "asc" } }, documents: { select: { id: true, type: true, fileName: true, sizeBytes: true, createdAt: true } } }, orderBy: { createdAt: "desc" } },
        transportOfferings: { include: { vehicle: { include: { blockedDates: { orderBy: { date: "asc" } }, documents: { select: { id: true, type: true, fileName: true, sizeBytes: true, createdAt: true } } } } }, orderBy: { createdAt: "desc" } },
      },
      orderBy: { createdAt: "asc" },
    });
    const guideIds = guideProfiles.map((guide) => guide.id);
    const bookings = guideIds.length ? await prisma.booking.findMany({
      where: { guideId: { in: guideIds } },
      include: {
        guide: { select: { id: true, name: true } },
        agency: { select: { id: true, name: true } },
        tourist: { select: { id: true, name: true } },
        tour: { select: { id: true, name: true } },
      },
      orderBy: { startDate: "asc" },
      take: 100,
    }) : [];
    const transportBookings = guideIds.length ? await prisma.transportBooking.findMany({
      where: { guideId: { in: guideIds } },
      include: {
        agency: { select: { id: true, name: true } },
        tourist: { select: { id: true, name: true } },
        offering: { select: { id: true, title: true, mode: true, serviceType: true } },
        driver: { select: { id: true, name: true } },
        guide: { select: { id: true, name: true } },
        vehicle: { select: { id: true, type: true, make: true, model: true } },
      },
      orderBy: { startAt: "asc" },
      take: 100,
    }) : [];
    return NextResponse.json({ guideProfiles, bookings, transportBookings });
  } catch (error) {
    return errorResponse(error);
  }
}

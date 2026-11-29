import { NextResponse } from "next/server";
import { getSession, ensureVerified } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { errorResponse } from "@/lib/http";

export async function GET() {
  try {
    const session = await getSession();
    if (!session) throw new Error("Unauthorized");
    ensureVerified(session);
    const driverProfiles = await prisma.driverProfile.findMany({
      where: { userId: session.id },
      include: {
        agency: { select: { id: true, name: true, status: true, providerType: true } },
        vehicles: {
          include: {
            blockedDates: { orderBy: { date: "asc" } },
            documents: { select: { id: true, type: true, fileName: true, sizeBytes: true, createdAt: true } },
          },
          orderBy: { createdAt: "desc" },
        },
        workingDays: { orderBy: { weekday: "asc" } },
        blockedDates: { orderBy: { date: "asc" } },
        documents: { select: { id: true, type: true, fileName: true, sizeBytes: true, createdAt: true } },
        offerings: {
          include: {
            vehicle: {
              include: {
                blockedDates: { orderBy: { date: "asc" } },
                documents: { select: { id: true, type: true, fileName: true, sizeBytes: true, createdAt: true } },
              },
            },
          },
          orderBy: { createdAt: "desc" },
        },
      },
      orderBy: { createdAt: "asc" },
    });
    const driverIds = driverProfiles.map((driver) => driver.id);
    const transportBookings = driverIds.length ? await prisma.transportBooking.findMany({
      where: { driverId: { in: driverIds } },
      include: {
        agency: { select: { id: true, name: true } },
        tourist: { select: { id: true, name: true, email: true } },
        offering: { select: { id: true, title: true, mode: true, serviceType: true } },
        driver: { select: { id: true, name: true } },
        guide: { select: { id: true, name: true } },
        vehicle: { select: { id: true, type: true, make: true, model: true } },
      },
      orderBy: { startAt: "asc" },
      take: 100,
    }) : [];
    return NextResponse.json({ driverProfiles, transportBookings });
  } catch (error) {
    return errorResponse(error);
  }
}

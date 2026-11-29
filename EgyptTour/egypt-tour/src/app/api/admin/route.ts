import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { errorResponse } from "@/lib/http";
export async function GET() {
  try {
    const session = await getSession(); if (!session) throw new Error("Unauthorized"); if (session.platformRole !== "SUPER_ADMIN") throw new Error("Forbidden");
    const [agencies, guides, drivers, vehicles, transportOfferings, transportBookings, tours, bookings, users, logs, driverInvitations] = await Promise.all([
      prisma.agency.findMany({ include: { members: { include: { user: { select: { name: true, email: true } } } }, documents: { select: { id: true, type: true, fileName: true, sizeBytes: true, createdAt: true } }, _count: { select: { guides: true, tours: true, bookings: true } } }, orderBy: { createdAt: "desc" }, take: 100 }),
      prisma.guideProfile.findMany({ include: { agency: { select: { name: true, status: true } }, documents: { select: { id: true, type: true, fileName: true, sizeBytes: true, createdAt: true } } }, orderBy: { createdAt: "desc" }, take: 100 }),
      prisma.driverProfile.findMany({ include: { agency: { select: { id: true, name: true, status: true } }, vehicles: true, workingDays: true, blockedDates: true, documents: { select: { id: true, type: true, fileName: true, sizeBytes: true, createdAt: true } }, invitations: { select: { id: true, email: true, expiresAt: true, acceptedAt: true } } }, orderBy: { createdAt: "desc" }, take: 100 }),
      prisma.vehicle.findMany({ include: { agency: { select: { id: true, name: true, status: true } }, driver: { select: { name: true } }, guide: { select: { name: true } }, blockedDates: true, documents: { select: { id: true, type: true, fileName: true, sizeBytes: true, createdAt: true } } }, orderBy: { createdAt: "desc" }, take: 100 }),
      prisma.transportOffering.findMany({ include: { agency: { select: { id: true, name: true, status: true } }, driver: { select: { name: true } }, guide: { select: { name: true } }, vehicle: true }, orderBy: { createdAt: "desc" }, take: 200 }),
      prisma.transportBooking.findMany({ include: { agency: { select: { id: true, name: true } }, tourist: { select: { name: true, email: true } }, offering: { select: { title: true, mode: true, serviceType: true } }, driver: { select: { name: true } }, guide: { select: { name: true } }, vehicle: { select: { type: true, make: true, model: true } } }, orderBy: { createdAt: "desc" }, take: 100 }),
      prisma.tour.findMany({ include: { agency: { select: { id: true, name: true, status: true } } }, orderBy: { name: "asc" }, take: 200 }),
      prisma.booking.findMany({ include: { guide: true, agency: true, tourist: { select: { name: true, email: true } }, transportOffering: { select: { id: true, title: true, mode: true } }, vehicle: { select: { type: true, make: true, model: true } } }, orderBy: { createdAt: "desc" }, take: 100 }),
      prisma.user.findMany({ select: { id: true, email: true, name: true, platformRole: true, isActive: true, createdAt: true }, orderBy: { createdAt: "desc" }, take: 100 }),
      prisma.auditLog.findMany({ include: { actor: { select: { name: true, email: true } } }, orderBy: { createdAt: "desc" }, take: 100 }),
      prisma.driverInvitation.findMany({ include: { driver: { select: { name: true } }, agency: { select: { name: true } } }, orderBy: { createdAt: "desc" }, take: 100 }),
    ]);
    return NextResponse.json({ agencies, guides, drivers, vehicles, transportOfferings, transportBookings, tours, bookings, users, logs, driverInvitations });
  } catch (error) { return errorResponse(error); }
}

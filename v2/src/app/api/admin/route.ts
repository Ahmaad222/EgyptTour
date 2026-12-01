import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { errorResponse } from "@/lib/http";
export async function GET() {
  try {
    const session = await getSession(); if (!session) throw new Error("Unauthorized"); if (session.platformRole !== "SUPER_ADMIN") throw new Error("Forbidden");
    const [agencies, guides, bookings, users, logs, drivers, vehicles, transportOfferings, reviews, commissionRules, commissionEntries, payments] = await Promise.all([
      prisma.agency.findMany({ include: { members: { include: { user: { select: { name: true, email: true } } } }, documents: { select: { id: true, type: true, fileName: true, sizeBytes: true, createdAt: true } }, _count: { select: { guides: true, tours: true, bookings: true } } }, orderBy: { createdAt: "desc" }, take: 100 }),
      prisma.guideProfile.findMany({ include: { agency: { select: { name: true, status: true } }, user: { select: { id: true, name: true, email: true } }, documents: { select: { id: true, type: true, fileName: true, sizeBytes: true, createdAt: true } } }, orderBy: { createdAt: "desc" }, take: 100 }),
      prisma.booking.findMany({ include: { guide: true, agency: true, tourist: { select: { name: true, email: true } }, transportSegments: { include: { transportOffering: { include: { vehicle: true, driverProfile: true, guideProfile: true } } } }, review: true, commissionEntry: true, payments: { select: { id: true, provider: true, status: true, amount: true, platformCommissionAmount: true, providerNetAmount: true, createdAt: true, paidAt: true }, orderBy: { createdAt: "desc" } } }, orderBy: { createdAt: "desc" }, take: 100 }),
      prisma.user.findMany({ select: { id: true, email: true, name: true, platformRole: true, accountType: true, isActive: true, createdAt: true }, orderBy: { createdAt: "desc" }, take: 100 }),
      prisma.auditLog.findMany({ include: { actor: { select: { name: true, email: true } } }, orderBy: { createdAt: "desc" }, take: 100 }),
      prisma.driverProfile.findMany({ include: { agency: { select: { id: true, name: true, status: true } }, vehicles: true }, orderBy: { createdAt: "desc" }, take: 100 }),
      prisma.vehicle.findMany({ include: { agency: { select: { id: true, name: true } }, driverProfile: true, guideProfile: true }, orderBy: { createdAt: "desc" }, take: 100 }),
      prisma.transportOffering.findMany({ include: { agency: { select: { id: true, name: true, status: true } }, vehicle: true, driverProfile: true, guideProfile: true }, orderBy: { createdAt: "desc" }, take: 100 }),
      prisma.guideReview.findMany({ include: { tourist: { select: { name: true, email: true } }, guide: { select: { id: true, name: true } }, booking: { select: { id: true, startDate: true, endDate: true } } }, orderBy: { createdAt: "desc" }, take: 100 }),
      prisma.commissionRule.findMany({ orderBy: [{ serviceType: "asc" }, { providerType: "asc" }] }),
      prisma.commissionEntry.findMany({ include: { agency: { select: { name: true } }, commissionRule: { select: { name: true } }, booking: { select: { id: true } }, transportBooking: { select: { id: true, serviceType: true } } }, orderBy: { createdAt: "desc" }, take: 100 }),
      prisma.payment.findMany({ select: { id: true, provider: true, status: true, amount: true, currency: true, platformCommissionAmount: true, providerNetAmount: true, createdAt: true, paidAt: true, tourist: { select: { name: true, email: true } }, booking: { select: { id: true, tourLabel: true, agency: { select: { name: true } } } } }, orderBy: { createdAt: "desc" }, take: 200 }),
    ]);
    return NextResponse.json({ agencies, guides, bookings, users, logs, drivers, vehicles, transportOfferings, reviews, commissionRules, commissionEntries, payments });
  } catch (error) { return errorResponse(error); }
}

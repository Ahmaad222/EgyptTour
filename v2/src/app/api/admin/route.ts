import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { errorResponse } from "@/lib/http";
export async function GET() {
  try {
    const session = await getSession(); if (!session) throw new Error("Unauthorized"); if (session.platformRole !== "SUPER_ADMIN") throw new Error("Forbidden");
    const [agencies, guides, bookings, users, logs] = await Promise.all([
      prisma.agency.findMany({ include: { members: { include: { user: { select: { name: true, email: true } } } }, documents: { select: { id: true, type: true, fileName: true, sizeBytes: true, createdAt: true } }, _count: { select: { guides: true, tours: true, bookings: true } } }, orderBy: { createdAt: "desc" }, take: 100 }),
      prisma.guideProfile.findMany({ include: { agency: { select: { name: true, status: true } }, user: { select: { id: true, name: true, email: true } }, documents: { select: { id: true, type: true, fileName: true, sizeBytes: true, createdAt: true } } }, orderBy: { createdAt: "desc" }, take: 100 }),
      prisma.booking.findMany({ include: { guide: true, agency: true, tourist: { select: { name: true, email: true } } }, orderBy: { createdAt: "desc" }, take: 100 }),
      prisma.user.findMany({ select: { id: true, email: true, name: true, platformRole: true, accountType: true, isActive: true, createdAt: true }, orderBy: { createdAt: "desc" }, take: 100 }),
      prisma.auditLog.findMany({ include: { actor: { select: { name: true, email: true } } }, orderBy: { createdAt: "desc" }, take: 100 }),
    ]);
    return NextResponse.json({ agencies, guides, bookings, users, logs });
  } catch (error) { return errorResponse(error); }
}

import { NextResponse } from "next/server";
import { getSession, ensureVerified } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { readPrivateFile } from "@/lib/storage";
import { errorResponse } from "@/lib/http";
export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const session = await getSession(); if (!session) throw new Error("Unauthorized"); ensureVerified(session);
    const { id } = await context.params;
    const guideDoc = await prisma.document.findUnique({ where: { id }, include: { guide: true } });
    const agencyDoc = guideDoc ? null : await prisma.agencyDocument.findUnique({ where: { id } });
    const transportDoc = guideDoc || agencyDoc ? null : await prisma.transportDocument.findUnique({ where: { id }, include: { driver: true, vehicle: { include: { driver: true, guide: true } } } });
    const agencyId = guideDoc?.guide.agencyId || agencyDoc?.agencyId || transportDoc?.driver?.agencyId || transportDoc?.vehicle?.agencyId;
    const isTransportOwner = transportDoc?.driver?.userId === session.id || transportDoc?.vehicle?.driver?.userId === session.id || transportDoc?.vehicle?.guide?.userId === session.id;
    if (!agencyId || (session.platformRole !== "SUPER_ADMIN" && !isTransportOwner && !session.memberships.some((m) => m.agencyId === agencyId))) throw new Error("Forbidden");
    const doc = guideDoc || agencyDoc || transportDoc!; const bytes = await readPrivateFile(doc.storageKey);
    return new NextResponse(bytes, { headers: { "Content-Type": doc.mimeType, "Content-Disposition": `attachment; filename="${encodeURIComponent(doc.fileName)}"`, "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff" } });
  } catch (error) { return errorResponse(error); }
}

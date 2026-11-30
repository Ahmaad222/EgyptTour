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
    const agencyId = guideDoc?.guide.agencyId || agencyDoc?.agencyId;
    const guideOwner = guideDoc?.guide.userId === session.id;
    if (!guideOwner && (!agencyId || (session.platformRole !== "SUPER_ADMIN" && !session.memberships.some((m) => m.agencyId === agencyId)))) {
      throw new Error("Forbidden");
    }
    const doc = guideDoc || agencyDoc!; const bytes = await readPrivateFile(doc.storageKey);
    return new NextResponse(bytes, { headers: { "Content-Type": doc.mimeType, "Content-Disposition": `attachment; filename="${encodeURIComponent(doc.fileName)}"`, "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff" } });
  } catch (error) { return errorResponse(error); }
}

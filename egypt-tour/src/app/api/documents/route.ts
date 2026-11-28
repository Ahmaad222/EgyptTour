import { NextResponse } from "next/server";
import { getSession, ensureVerified } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { saveAndCreatePrivateRecord } from "@/lib/storage";
import { errorResponse } from "@/lib/http";
import { assertSameOrigin } from "@/lib/security";
export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    const session = await getSession(); if (!session) throw new Error("Unauthorized"); ensureVerified(session);
    const form = await request.formData(); const file = form.get("file"); const guideId = String(form.get("guideId") || ""); const agencyId = String(form.get("agencyId") || "");
    if (!(file instanceof File)) throw new Error("Choose a file to upload.");
    if (guideId) {
      const guide = await prisma.guideProfile.findUnique({ where: { id: guideId } });
      if (!guide || (session.platformRole !== "SUPER_ADMIN" && !session.memberships.some((m) => m.agencyId === guide.agencyId))) throw new Error("Forbidden");
      const type = String(form.get("type") || "CV"); if (!["CV", "LICENSE", "CERTIFICATE", "PHOTO"].includes(type)) throw new Error("Invalid guide document type.");
      const { record: document } = await saveAndCreatePrivateRecord(file, (stored) => prisma.$transaction(async (tx) => {
          const created = await tx.document.create({ data: { guideId, type: type as "CV" | "LICENSE" | "CERTIFICATE" | "PHOTO", storageKey: stored.key, sizeBytes: stored.sizeBytes, mimeType: stored.mimeType, fileName: stored.fileName }, select: { id: true, type: true, sizeBytes: true, mimeType: true, fileName: true, createdAt: true } });
          await tx.auditLog.create({ data: { actorUserId: session.id, action: session.platformRole === "SUPER_ADMIN" ? "ADMIN_GUIDE_DOCUMENT_UPLOADED" : "AGENCY_GUIDE_DOCUMENT_UPLOADED", entityType: "Document", entityId: created.id, agencyId: guide.agencyId } });
          return created;
        }));
      return NextResponse.json({ document }, { status: 201 });
    }
    const member = session.memberships.find((m) => m.agencyId === agencyId);
    if (!agencyId || (!member && session.platformRole !== "SUPER_ADMIN")) throw new Error("Forbidden");
    const type = String(form.get("type") || "LICENSE"); if (!["LICENSE", "COMMERCIAL_REGISTER", "TAX_CARD", "OTHER"].includes(type)) throw new Error("Invalid agency document type.");
    const { record: document } = await saveAndCreatePrivateRecord(file, (stored) => prisma.$transaction(async (tx) => {
        const created = await tx.agencyDocument.create({ data: { agencyId, type: type as "LICENSE" | "COMMERCIAL_REGISTER" | "TAX_CARD" | "OTHER", storageKey: stored.key, sizeBytes: stored.sizeBytes, mimeType: stored.mimeType, fileName: stored.fileName }, select: { id: true, type: true, sizeBytes: true, mimeType: true, fileName: true, createdAt: true } });
        await tx.auditLog.create({ data: { actorUserId: session.id, action: session.platformRole === "SUPER_ADMIN" ? "ADMIN_AGENCY_DOCUMENT_UPLOADED" : "AGENCY_DOCUMENT_UPLOADED", entityType: "AgencyDocument", entityId: created.id, agencyId } });
        return created;
      }));
    return NextResponse.json({ document }, { status: 201 });
  } catch (error) { return errorResponse(error); }
}

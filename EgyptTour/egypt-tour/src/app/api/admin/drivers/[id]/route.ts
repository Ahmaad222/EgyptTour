import { NextResponse } from "next/server";
import { z } from "zod";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { errorResponse } from "@/lib/http";
import { assertSameOrigin } from "@/lib/security";

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    assertSameOrigin(request);
    const session = await getSession();
    if (!session || session.platformRole !== "SUPER_ADMIN") throw new Error("Forbidden");
    const { id } = await context.params;
    const { status } = z.object({ status: z.enum(["PENDING", "APPROVED", "REJECTED", "SUSPENDED"]) }).parse(await request.json());
    const current = await prisma.driverProfile.findUnique({ where: { id }, include: { documents: { select: { type: true } } } });
    if (!current) throw new Error("Not found");
    if (status === "APPROVED" && !current.documents.some((document) => document.type === "DRIVER_LICENSE")) throw new Error("Upload and review a driving licence document before approving this driver.");
    const driver = await prisma.$transaction(async (tx) => {
      const updated = await tx.driverProfile.update({ where: { id }, data: { status } });
      await tx.auditLog.create({ data: { actorUserId: session.id, action: "ADMIN_DRIVER_STATUS_CHANGED", entityType: "DriverProfile", entityId: id, agencyId: current.agencyId, metadata: { status } } });
      return updated;
    });
    return NextResponse.json({ driver });
  } catch (error) { return errorResponse(error); }
}

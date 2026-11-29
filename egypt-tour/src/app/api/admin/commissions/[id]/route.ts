import { NextResponse } from "next/server";
import { z } from "zod";
import { getSession } from "@/lib/auth";
import { errorResponse } from "@/lib/http";
import { prisma } from "@/lib/prisma";
import { assertSameOrigin } from "@/lib/security";

const rateSchema = z.coerce.number().finite().gt(0).max(100)
  .refine((value) => Math.abs(value * 100 - Math.round(value * 100)) < 0.000001, "Use up to two decimal places.");

const updateSchema = z.object({
  name: z.string().trim().min(2).max(80).optional(),
  ratePercent: rateSchema.optional(),
  earningTrigger: z.enum(["ON_CONFIRMATION", "ON_COMPLETION"]).optional(),
  isActive: z.boolean().optional(),
}).refine((value) => Object.keys(value).length > 0, "Provide at least one field to update.");

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    assertSameOrigin(request);
    const session = await getSession();
    if (!session) throw new Error("Unauthorized");
    if (session.platformRole !== "SUPER_ADMIN") throw new Error("Forbidden");
    const { id } = await context.params;
    const input = updateSchema.parse(await request.json());

    const rule = await prisma.$transaction(async (tx) => {
      const current = await tx.commissionRule.findUnique({ where: { id } });
      if (!current) throw new Error("Not found");
      if (input.isActive === true) {
        await tx.commissionRule.updateMany({
          where: { id: { not: id }, serviceType: current.serviceType, providerType: current.providerType, isActive: true },
          data: { isActive: false },
        });
      }
      const updated = await tx.commissionRule.update({
        where: { id },
        data: {
          ...(input.name !== undefined ? { name: input.name } : {}),
          ...(input.ratePercent !== undefined ? { rateBps: Math.round(input.ratePercent * 100) } : {}),
          ...(input.earningTrigger !== undefined ? { earningTrigger: input.earningTrigger } : {}),
          ...(input.isActive !== undefined ? { isActive: input.isActive } : {}),
        },
      });
      await tx.auditLog.create({
        data: {
          actorUserId: session.id,
          action: "COMMISSION_RULE_UPDATED",
          entityType: "CommissionRule",
          entityId: id,
          metadata: { serviceType: updated.serviceType, providerType: updated.providerType, rateBps: updated.rateBps, earningTrigger: updated.earningTrigger, isActive: updated.isActive },
        },
      });
      return updated;
    }, { isolationLevel: "Serializable" });
    return NextResponse.json({ rule });
  } catch (error) {
    return errorResponse(error);
  }
}

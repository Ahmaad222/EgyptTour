import { NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { z } from "zod";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { assertSameOrigin } from "@/lib/security";
import { errorResponse } from "@/lib/http";

export async function GET() {
  try {
    const session = await getSession();
    if (!session) throw new Error("Unauthorized");
    if (session.platformRole !== "SUPER_ADMIN") throw new Error("Forbidden");
    const [rules, entries] = await Promise.all([
      prisma.commissionRule.findMany({ orderBy: [{ serviceType: "asc" }, { providerType: "asc" }] }),
      prisma.commissionEntry.findMany({ include: { agency: { select: { name: true } } }, orderBy: { createdAt: "desc" }, take: 200 }),
    ]);
    return NextResponse.json({ rules, entries });
  } catch (error) { return errorResponse(error); }
}

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    const session = await getSession();
    if (!session) throw new Error("Unauthorized");
    if (session.platformRole !== "SUPER_ADMIN") throw new Error("Forbidden");
    const input = z.object({
      name: z.string().trim().min(3).max(100),
      serviceType: z.enum(["TOUR", "TRANSPORT"]),
      providerType: z.enum(["AGENCY", "INDEPENDENT_GUIDE", "TRANSPORT_PROVIDER"]).nullable(),
      rateBps: z.coerce.number().int().min(1).max(10000),
      earningTrigger: z.enum(["ON_CONFIRMATION", "ON_PAYMENT", "ON_COMPLETION"]),
      isActive: z.boolean().default(true),
    }).parse(await request.json());
    const rule = await prisma.$transaction(async (tx) => {
      if (input.isActive) await tx.commissionRule.updateMany({
        where: { serviceType: input.serviceType, providerType: input.providerType, isActive: true },
        data: { isActive: false, updatedAt: new Date() },
      });
      const created = await tx.commissionRule.create({
        data: { id: randomUUID(), ...input, calculationBase: "FINAL_PRICE", createdAt: new Date(), updatedAt: new Date() },
      });
      await tx.auditLog.create({ data: { actorUserId: session.id, action: "COMMISSION_RULE_CREATED", entityType: "CommissionRule", entityId: created.id, metadata: { serviceType: input.serviceType, providerType: input.providerType, rateBps: input.rateBps, earningTrigger: input.earningTrigger, isActive: input.isActive } } });
      return created;
    });
    return NextResponse.json({ rule, message: "Commission rule saved. It applies to future booking confirmations." }, { status: 201 });
  } catch (error) { return errorResponse(error); }
}

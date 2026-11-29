import { NextResponse } from "next/server";
import { z } from "zod";
import { getSession } from "@/lib/auth";
import { errorResponse } from "@/lib/http";
import { prisma } from "@/lib/prisma";
import { assertSameOrigin } from "@/lib/security";

const rateSchema = z.coerce.number().finite().gt(0).max(100)
  .refine((value) => Math.abs(value * 100 - Math.round(value * 100)) < 0.000001, "Use up to two decimal places.");

const createSchema = z.object({
  name: z.string().trim().min(2).max(80),
  serviceType: z.enum(["TOUR", "TRANSPORT"]),
  providerType: z.enum(["AGENCY", "INDEPENDENT_GUIDE", "TRANSPORT_PROVIDER"]).nullable().optional(),
  ratePercent: rateSchema,
  earningTrigger: z.enum(["ON_CONFIRMATION", "ON_COMPLETION"]),
  isActive: z.boolean().default(false),
});

async function requireAdmin() {
  const session = await getSession();
  if (!session) throw new Error("Unauthorized");
  if (session.platformRole !== "SUPER_ADMIN") throw new Error("Forbidden");
  return session;
}

export async function GET() {
  try {
    await requireAdmin();
    const [rules, entries, summary] = await Promise.all([
      prisma.commissionRule.findMany({ orderBy: [{ serviceType: "asc" }, { providerType: "asc" }, { createdAt: "desc" }] }),
      prisma.commissionEntry.findMany({
        include: {
          agency: { select: { id: true, name: true } },
          booking: { select: { id: true, tourLabel: true, startDate: true, endDate: true } },
          transportBooking: { select: { id: true, startAt: true, endAt: true, offering: { select: { title: true } } } },
        },
        orderBy: { createdAt: "desc" },
        take: 150,
      }),
      prisma.commissionEntry.groupBy({
        by: ["status", "currency"],
        _sum: { grossAmount: true, commissionAmount: true, providerNetAmount: true },
        _count: { _all: true },
      }),
    ]);
    return NextResponse.json({ rules, entries, summary });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    const session = await requireAdmin();
    const input = createSchema.parse(await request.json());
    const providerType = input.providerType ?? null;
    const rateBps = Math.round(input.ratePercent * 100);
    const rule = await prisma.$transaction(async (tx) => {
      if (input.isActive) {
        await tx.commissionRule.updateMany({
          where: { serviceType: input.serviceType, providerType, isActive: true },
          data: { isActive: false },
        });
      }
      const created = await tx.commissionRule.create({
        data: {
          name: input.name,
          serviceType: input.serviceType,
          providerType,
          rateBps,
          calculationBase: "FINAL_PRICE",
          earningTrigger: input.earningTrigger,
          isActive: input.isActive,
        },
      });
      await tx.auditLog.create({
        data: {
          actorUserId: session.id,
          action: "COMMISSION_RULE_CREATED",
          entityType: "CommissionRule",
          entityId: created.id,
          metadata: { serviceType: created.serviceType, providerType: created.providerType, rateBps: created.rateBps, earningTrigger: created.earningTrigger, isActive: created.isActive },
        },
      });
      return created;
    }, { isolationLevel: "Serializable" });
    return NextResponse.json({ rule }, { status: 201 });
  } catch (error) {
    return errorResponse(error);
  }
}

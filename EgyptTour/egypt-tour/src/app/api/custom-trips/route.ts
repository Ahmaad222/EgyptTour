import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getSession, ensureVerified } from "@/lib/auth";
import { errorResponse } from "@/lib/http";
import { assertSameOrigin } from "@/lib/security";
const schema = z.object({
  title: z.string().trim().min(3).max(120),
  startDate: z.iso.date(),
  endDate: z.iso.date(),
  groupSize: z.coerce.number().int().min(1).max(100),
  budget: z.coerce.number().nonnegative().max(1000000).optional().nullable(),
  preferences: z.string().trim().max(3000).optional(),
  itinerary: z.array(z.object({ day: z.coerce.number().int().min(1).max(60), date: z.iso.date().optional(), city: z.string().trim().min(2).max(80), stops: z.array(z.string().trim().min(2).max(120)).min(1).max(12), notes: z.string().max(1000).optional() })).min(1).max(60),
});
export async function GET() {
  try {
    const session = await getSession();
    if (!session) throw new Error("Unauthorized");
    ensureVerified(session);
    if (session.platformRole === "SUPER_ADMIN") {
      const requests = await prisma.customTripRequest.findMany({ include: { tourist: { select: { id: true, name: true, email: true } }, agency: { select: { id: true, name: true } } }, orderBy: { createdAt: "desc" } });
      return NextResponse.json({ requests });
    }
    const agencyIds = session.memberships.filter((m) => m.agency.status === "APPROVED").map((m) => m.agencyId);
    const where = agencyIds.length
      ? { OR: [{ touristId: session.id }, { status: "OPEN" as const, agencyId: null }, { agencyId: { in: agencyIds } }] }
      : { touristId: session.id };
    const requests = await prisma.customTripRequest.findMany({
      where,
      include: { tourist: { select: { id: true, name: true } }, agency: { select: { id: true, name: true } } },
      orderBy: { createdAt: "desc" },
    });
    const safeRequests = requests.map(({ commissionRate, platformCommission, ...request }) => {
      const isAssignedAgency = Boolean(request.agencyId && agencyIds.includes(request.agencyId) && request.touristId !== session.id);
      return {
        ...request,
        commissionRate: isAssignedAgency ? commissionRate : null,
        platformCommission: isAssignedAgency ? platformCommission : null,
      };
    });
    return NextResponse.json({ requests: safeRequests });
  } catch (error) { return errorResponse(error); }
}
export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    const session = await getSession();
    if (!session) throw new Error("Unauthorized");
    ensureVerified(session);
    const input = schema.parse(await request.json());
    if (session.platformRole === "SUPER_ADMIN") throw new Error("Administrator accounts cannot submit tourist trip requests.");
    if (input.endDate < input.startDate) throw new Error("End date must be on or after the start date.");
    const trip = await prisma.customTripRequest.create({ data: { touristId: session.id, title: input.title, startDate: new Date(input.startDate + "T00:00:00.000Z"), endDate: new Date(input.endDate + "T00:00:00.000Z"), groupSize: input.groupSize, budget: input.budget ?? null, preferences: input.preferences, itinerary: input.itinerary } });
    return NextResponse.json({ trip }, { status: 201 });
  } catch (error) { return errorResponse(error); }
}

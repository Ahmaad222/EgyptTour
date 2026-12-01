import { NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getSession, ensureVerified } from "@/lib/auth";
import { assertSameOrigin } from "@/lib/security";
import { errorResponse } from "@/lib/http";

const offeringInclude = {
  vehicle: { select: { id: true, type: true, make: true, model: true, passengerCapacity: true, luggageCapacity: true } },
  driverProfile: { select: { id: true, name: true, status: true } },
  guideProfile: { select: { id: true, name: true, status: true } },
  agency: { select: { id: true, name: true, status: true } },
} as const;

export async function GET(request: Request) {
  try {
    const url = new URL(request.url);
    const agencyId = url.searchParams.get("agencyId");
    const serviceType = url.searchParams.get("serviceType");
    const city = url.searchParams.get("city");
    const validServiceTypes = ["AIRPORT_TRANSFER", "HOTEL_TRANSFER", "CITY_TRANSFER", "INTERCITY_TRANSFER", "GUIDED_DAY"];
    if (serviceType && !validServiceTypes.includes(serviceType)) return NextResponse.json({ error: "Invalid transport service type." }, { status: 400 });
    const offerings = await prisma.transportOffering.findMany({
      where: {
        isActive: true, status: "APPROVED", currency: "USD",
        agency: { status: "APPROVED" },
        vehicle: { status: "APPROVED" },
        ...(agencyId ? { agencyId } : {}),
        ...(serviceType ? { serviceType: serviceType as "AIRPORT_TRANSFER" | "HOTEL_TRANSFER" | "CITY_TRANSFER" | "INTERCITY_TRANSFER" | "GUIDED_DAY" } : {}),
        ...(city ? { OR: [{ city }, { destinations: { has: city } }] } : {}),
        AND: [
          { OR: [{ driverId: null }, { driverProfile: { is: { status: "APPROVED" } } }] },
          { OR: [{ guideId: null }, { guideProfile: { is: { status: "APPROVED" } } }] },
        ],
      },
      include: offeringInclude,
      orderBy: [{ price: "asc" }, { createdAt: "desc" }],
      take: 100,
    });
    return NextResponse.json({ offerings });
  } catch (error) { return errorResponse(error); }
}

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    const session = await getSession();
    if (!session) throw new Error("Unauthorized");
    ensureVerified(session);
    const input = z.object({
      agencyId: z.string().min(1), driverId: z.string().optional().nullable(), guideId: z.string().optional().nullable(),
      vehicleId: z.string().min(1), mode: z.enum(["DRIVER_ONLY","DRIVER_AND_GUIDE","GUIDE_AS_DRIVER"]),
      serviceType: z.enum(["AIRPORT_TRANSFER","HOTEL_TRANSFER","CITY_TRANSFER","INTERCITY_TRANSFER","GUIDED_DAY"]),
      title: z.string().trim().min(3).max(120), description: z.string().trim().min(10).max(1500),
      city: z.string().trim().min(2).max(80), destinations: z.array(z.string().trim().min(2).max(80)).max(30).default([]),
      pricingModel: z.enum(["PER_TRIP","PER_HOUR","PER_DAY"]).default("PER_TRIP"),
      price: z.coerce.number().finite().positive().max(100000), currency: z.literal("USD").default("USD"),
      maxPassengers: z.coerce.number().int().min(1).max(100), maxLuggage: z.coerce.number().int().min(0).max(100).default(2),
    }).parse(await request.json());
    const member = session.memberships.find((m) => m.agencyId === input.agencyId);
    if (session.platformRole !== "SUPER_ADMIN" && !member) throw new Error("Forbidden");
    if (member && !["OWNER","STAFF"].includes(member.role)) throw new Error("Forbidden");
    const validMode = input.mode === "DRIVER_ONLY" ? Boolean(input.driverId) && !input.guideId
      : input.mode === "DRIVER_AND_GUIDE" ? Boolean(input.driverId) && Boolean(input.guideId)
      : !input.driverId && Boolean(input.guideId);
    if (!validMode) throw new Error("Selected transport mode needs the correct driver/guide combination.");
    const [vehicle, driver, guide, agency] = await Promise.all([
      prisma.vehicle.findFirst({ where: { id: input.vehicleId, agencyId: input.agencyId }, select: { id: true, driverId: true, guideId: true, passengerCapacity: true, luggageCapacity: true, status: true } }),
      input.driverId ? prisma.driverProfile.findFirst({ where: { id: input.driverId, agencyId: input.agencyId }, select: { id: true } }) : null,
      input.guideId ? prisma.guideProfile.findFirst({ where: { id: input.guideId, agencyId: input.agencyId }, select: { id: true } }) : null,
      prisma.agency.findUnique({ where: { id: input.agencyId }, select: { id: true } }),
    ]);
    if (!agency || !vehicle || (input.driverId && !driver) || (input.guideId && !guide)) throw new Error("Vehicle, driver, guide and agency must belong to the same agency.");
    if (vehicle.passengerCapacity < input.maxPassengers || vehicle.luggageCapacity < input.maxLuggage) throw new Error("The selected vehicle cannot carry the advertised passenger or luggage capacity.");
    if (input.mode === "GUIDE_AS_DRIVER" ? vehicle.guideId !== input.guideId : vehicle.driverId !== input.driverId) throw new Error("The vehicle must belong to the selected driver or guide.");
    const offering = await prisma.transportOffering.create({
      data: { id: randomUUID(), ...input, status: "PENDING", isActive: true, updatedAt: new Date() },
      include: offeringInclude,
    });
    await prisma.auditLog.create({ data: { actorUserId: session.id, action: "TRANSPORT_OFFERING_CREATED", entityType: "TransportOffering", entityId: offering.id, agencyId: input.agencyId } });
    return NextResponse.json({ offering, message: "Transport service submitted for platform approval." }, { status: 201 });
  } catch (error) { return errorResponse(error); }
}

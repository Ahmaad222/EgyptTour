import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getSession, ensureVerified } from "@/lib/auth";
import { errorResponse } from "@/lib/http";
import { assertSameOrigin, rateLimit } from "@/lib/security";
import { isValidTransportModeOwners } from "@/lib/transport-rules";

const publicInclude = {
  agency: { select: { id: true, name: true, city: true, status: true, providerType: true } },
  driver: { select: { id: true, name: true, yearsExperience: true, languages: true, cities: true, status: true } },
  guide: { select: { id: true, name: true, yearsExperience: true, languages: true, cities: true, pricePerDay: true, status: true } },
  vehicle: { select: { id: true, type: true, make: true, model: true, year: true, color: true, passengerCapacity: true, luggageCapacity: true, amenities: true, description: true, status: true } },
} as const;

export async function GET(request: Request) {
  try {
    const params = new URL(request.url).searchParams;
    const city = params.get("city");
    const serviceType = params.get("serviceType");
    const mode = params.get("mode");
    const passengers = Number(params.get("passengers") || 0);
    const maxPrice = Number(params.get("maxPrice") || 0);
    const offerings = await prisma.transportOffering.findMany({
      where: {
        isActive: true,
        status: "APPROVED",
        agency: { status: "APPROVED" },
        vehicle: { status: "APPROVED" },
        OR: [
          { mode: "DRIVER_ONLY", driver: { is: { status: "APPROVED" } } },
          { mode: "DRIVER_AND_GUIDE", driver: { is: { status: "APPROVED" } }, guide: { is: { status: "APPROVED" } } },
          { mode: "GUIDE_AS_DRIVER", guide: { is: { status: "APPROVED" } } },
        ],
        ...(city ? { city: { contains: city, mode: "insensitive" } } : {}),
        ...(serviceType && ["AIRPORT_TRANSFER", "HOTEL_TRANSFER", "CITY_TRANSFER", "INTERCITY_TRANSFER", "GUIDED_DAY"].includes(serviceType) ? { serviceType: serviceType as never } : {}),
        ...(mode && ["DRIVER_ONLY", "DRIVER_AND_GUIDE", "GUIDE_AS_DRIVER"].includes(mode) ? { mode: mode as never } : {}),
        ...(passengers > 0 ? { maxPassengers: { gte: Math.min(passengers, 100) } } : {}),
        ...(maxPrice > 0 ? { price: { lte: maxPrice } } : {}),
      },
      include: publicInclude,
      orderBy: [{ city: "asc" }, { price: "asc" }],
      take: 100,
    });
    return NextResponse.json({ offerings });
  } catch (error) {
    return errorResponse(error);
  }
}

const createSchema = z.object({
  agencyId: z.string().min(1),
  mode: z.enum(["DRIVER_ONLY", "DRIVER_AND_GUIDE", "GUIDE_AS_DRIVER"]),
  serviceType: z.enum(["AIRPORT_TRANSFER", "HOTEL_TRANSFER", "CITY_TRANSFER", "INTERCITY_TRANSFER", "GUIDED_DAY"]),
  driverId: z.string().optional().nullable(),
  guideId: z.string().optional().nullable(),
  vehicleId: z.string().min(1),
  title: z.string().trim().min(3).max(120),
  description: z.string().trim().min(20).max(2000),
  city: z.string().trim().min(2).max(100),
  destinations: z.array(z.string().trim().min(2)).max(30).default([]),
  pricingModel: z.enum(["PER_TRIP", "PER_HOUR", "PER_DAY"]),
  price: z.coerce.number().positive().max(100000),
  currency: z.literal("USD").default("USD"),
  maxPassengers: z.coerce.number().int().min(1).max(100),
  maxLuggage: z.coerce.number().int().min(0).max(100).default(2),
}).superRefine((value, ctx) => {
  if (!isValidTransportModeOwners(value.mode, value.driverId, value.guideId)) {
    ctx.addIssue({ code: "custom", message: "Select the correct driver and guide for this service mode." });
  }
});

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    const session = await getSession();
    if (!session) throw new Error("Unauthorized");
    ensureVerified(session);
    const limited = rateLimit(request, "transport-offering-create", 30, 60 * 60_000, session.id);
    if (limited) return limited;
    const data = createSchema.parse(await request.json());
    const isMember = session.memberships.some((member) => member.agencyId === data.agencyId && ["OWNER", "STAFF"].includes(member.role));
    const [agency, vehicle, driver, guide] = await Promise.all([
      prisma.agency.findUnique({ where: { id: data.agencyId } }),
      prisma.vehicle.findUnique({ where: { id: data.vehicleId }, include: { driver: true, guide: true } }),
      data.driverId ? prisma.driverProfile.findUnique({ where: { id: data.driverId } }) : null,
      data.guideId ? prisma.guideProfile.findUnique({ where: { id: data.guideId } }) : null,
    ]);
    if (!agency || !vehicle || vehicle.agencyId !== data.agencyId) throw new Error("The selected provider or vehicle could not be found.");
    const ownsGuide = Boolean(guide && guide.userId === session.id);
    const ownsDriver = Boolean(driver && driver.userId === session.id);
    const admin = session.platformRole === "SUPER_ADMIN";
    const canManageDriver = isMember || ownsDriver || admin;
    const canManageGuide = isMember || ownsGuide || admin;
    if (data.mode === "DRIVER_ONLY" && !canManageDriver) throw new Error("You cannot publish services for this driver.");
    if (data.mode === "DRIVER_AND_GUIDE" && (!canManageDriver || !canManageGuide)) throw new Error("Only the provider team can pair this driver and guide.");
    if (data.mode === "GUIDE_AS_DRIVER" && !canManageGuide) throw new Error("You cannot publish services for this guide.");
    if (vehicle.status === "REJECTED" || vehicle.status === "SUSPENDED") throw new Error("This vehicle is not eligible for a new service listing.");
    if (data.mode === "DRIVER_ONLY" && (!driver || driver.agencyId !== agency.id || vehicle.driverId !== driver.id)) throw new Error("Driver-only services must use a vehicle assigned to that driver.");
    if (data.mode === "DRIVER_AND_GUIDE" && (!driver || !guide || driver.agencyId !== agency.id || guide.agencyId !== agency.id || (vehicle.driverId !== driver.id && vehicle.guideId !== guide.id))) throw new Error("A driver-and-guide service needs an approved provider team and a vehicle assigned to one of them.");
    if (data.mode === "GUIDE_AS_DRIVER" && (!guide || guide.agencyId !== agency.id || vehicle.guideId !== guide.id)) throw new Error("Guide-as-driver services must use a vehicle assigned to the selected guide.");
    if (guide && guide.status === "SUSPENDED") throw new Error("The selected guide is suspended.");
    if (driver && driver.status === "SUSPENDED") throw new Error("The selected driver is suspended.");

    const offering = await prisma.$transaction(async (tx) => {
      const created = await tx.transportOffering.create({
        data: {
          agencyId: agency.id,
          mode: data.mode,
          serviceType: data.serviceType,
          driverId: data.driverId || null,
          guideId: data.guideId || null,
          vehicleId: data.vehicleId,
          title: data.title,
          description: data.description,
          city: data.city,
          destinations: [...new Set(data.destinations)],
          pricingModel: data.pricingModel,
          price: data.price,
          currency: data.currency,
          maxPassengers: data.maxPassengers,
          maxLuggage: data.maxLuggage,
          status: "PENDING",
        },
        include: publicInclude,
      });
      await tx.auditLog.create({
        data: {
          actorUserId: session.id,
          action: "TRANSPORT_OFFERING_CREATED",
          entityType: "TransportOffering",
          entityId: created.id,
          agencyId: agency.id,
          metadata: { mode: data.mode, serviceType: data.serviceType, vehicleId: vehicle.id },
        },
      });
      return created;
    });
    return NextResponse.json({ offering }, { status: 201 });
  } catch (error) {
    return errorResponse(error);
  }
}

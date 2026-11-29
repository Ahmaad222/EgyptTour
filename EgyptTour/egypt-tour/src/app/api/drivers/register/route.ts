import { NextResponse } from "next/server";
import { randomInt } from "node:crypto";
import { z } from "zod";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { createSession, hashToken } from "@/lib/auth";
import { isEmailVerificationRequired } from "@/lib/auth-config";
import { sendTransactionalEmail, emailCodeMessage } from "@/lib/email";
import { errorResponse, slugify } from "@/lib/http";
import { assertSameOrigin, rateLimit } from "@/lib/security";

const serviceTypes = ["AIRPORT_TRANSFER", "HOTEL_TRANSFER", "CITY_TRANSFER", "INTERCITY_TRANSFER"] as const;
const schema = z.object({
  name: z.string().trim().min(2).max(100),
  email: z.string().trim().pipe(z.email()).transform((value) => value.toLowerCase()),
  password: z.string().min(10).max(100),
  phone: z.string().trim().min(5).max(40),
  address: z.string().trim().min(3).max(300),
  city: z.string().trim().min(2).max(100),
  licenseNumber: z.string().trim().min(3).max(100),
  bio: z.string().trim().min(20).max(2000),
  yearsExperience: z.coerce.number().int().min(0).max(70),
  languages: z.array(z.string().trim().min(2)).min(1).max(12),
  cities: z.array(z.string().trim().min(2)).min(1).max(20),
  vehicleType: z.enum(["SEDAN", "SUV", "VAN", "MINIBUS", "BUS", "LUXURY"]),
  vehicleMake: z.string().trim().min(2).max(60),
  vehicleModel: z.string().trim().min(1).max(60),
  vehicleYear: z.coerce.number().int().min(1990).max(2035).optional(),
  vehicleColor: z.string().trim().max(40).optional(),
  passengerCapacity: z.coerce.number().int().min(1).max(100),
  luggageCapacity: z.coerce.number().int().min(0).max(100),
  vehicleDescription: z.string().trim().max(1000).optional(),
  price: z.coerce.number().positive().max(100000),
  pricingModel: z.enum(["PER_TRIP", "PER_HOUR", "PER_DAY"]),
  serviceTypes: z.array(z.enum(serviceTypes)).min(1),
});

const labels: Record<(typeof serviceTypes)[number], string> = {
  AIRPORT_TRANSFER: "Private airport transfer",
  HOTEL_TRANSFER: "Hotel transfer",
  CITY_TRANSFER: "Private city transfer",
  INTERCITY_TRANSFER: "Private intercity transfer",
};

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    const data = schema.parse(await request.json());
    const limited = rateLimit(request, "independent-driver-register", 4, 60 * 60_000, data.email);
    if (limited) return limited;

    const passwordHash = await bcrypt.hash(data.password, 12);
    const requiresEmailVerification = isEmailVerificationRequired();
    const code = requiresEmailVerification ? String(randomInt(0, 1_000_000)).padStart(6, "0") : null;
    const now = new Date();
    const owner = await prisma.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: {
          name: data.name,
          email: data.email,
          passwordHash,
          emailVerifiedAt: requiresEmailVerification ? null : now,
        },
      });
      const provider = await tx.agency.create({
        data: {
          name: data.name,
          slug: `${slugify(data.name)}-transport-${Math.random().toString(36).slice(2, 7)}`,
          providerType: "TRANSPORT_PROVIDER",
          description: "Independent private driver and transport provider on Egypt Tour.",
          email: data.email,
          phone: data.phone,
          address: data.address,
          city: data.city,
          licenseNumber: data.licenseNumber,
          status: "PENDING",
        },
      });
      await tx.agencyMember.create({ data: { userId: user.id, agencyId: provider.id, role: "OWNER" } });
      const driver = await tx.driverProfile.create({
        data: {
          agencyId: provider.id,
          userId: user.id,
          name: data.name,
          bio: data.bio,
          yearsExperience: data.yearsExperience,
          licenseNumber: data.licenseNumber,
          languages: [...new Set(data.languages)],
          cities: [...new Set(data.cities)],
          status: "PENDING",
          workingDays: { createMany: { data: [0, 1, 2, 3, 4, 5, 6].map((weekday) => ({ weekday })) } },
        },
      });
      const vehicle = await tx.vehicle.create({
        data: {
          agencyId: provider.id,
          driverId: driver.id,
          type: data.vehicleType,
          make: data.vehicleMake,
          model: data.vehicleModel,
          year: data.vehicleYear,
          color: data.vehicleColor,
          passengerCapacity: data.passengerCapacity,
          luggageCapacity: data.luggageCapacity,
          description: data.vehicleDescription,
          status: "PENDING",
        },
      });
      for (const serviceType of [...new Set(data.serviceTypes)]) {
        await tx.transportOffering.create({
          data: {
            agencyId: provider.id,
            driverId: driver.id,
            vehicleId: vehicle.id,
            mode: "DRIVER_ONLY",
            serviceType,
            title: labels[serviceType],
            description: data.bio,
            city: data.city,
            destinations: [...new Set(data.cities)],
            pricingModel: data.pricingModel,
            price: data.price,
            maxPassengers: data.passengerCapacity,
            maxLuggage: data.luggageCapacity,
            status: "PENDING",
          },
        });
      }
      await tx.auditLog.create({
        data: {
          actorUserId: user.id,
          action: "INDEPENDENT_DRIVER_REGISTERED",
          entityType: "DriverProfile",
          entityId: driver.id,
          agencyId: provider.id,
          metadata: { vehicleId: vehicle.id, serviceTypes: data.serviceTypes },
        },
      });
      if (requiresEmailVerification && code) {
        await tx.authToken.create({
          data: {
            userId: user.id,
            type: "EMAIL_VERIFY",
            tokenHash: hashToken(code),
            expiresAt: new Date(now.getTime() + 10 * 60_000),
          },
        });
      }
      return user;
    });

    if (requiresEmailVerification && code) {
      await sendTransactionalEmail({ to: owner.email, ...emailCodeMessage(code, "verify") });
    } else {
      await createSession(owner.id);
    }
    return NextResponse.json({
      user: { id: owner.id, name: owner.name, email: owner.email },
      requiresEmailVerification,
      message: requiresEmailVerification
        ? "Your driver and vehicle application is submitted for review. Verify your email to continue."
        : "Your driver and vehicle application is submitted for review. You can continue to your dashboard.",
    }, { status: 201 });
  } catch (error) {
    return errorResponse(error);
  }
}

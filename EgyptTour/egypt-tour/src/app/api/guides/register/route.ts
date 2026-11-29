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
  pricePerDay: z.coerce.number().positive().max(100000),
  workingDays: z.array(z.coerce.number().int().min(0).max(6)).min(1),
  hasVehicle: z.boolean().default(false),
  vehicleType: z.enum(["SEDAN", "SUV", "VAN", "MINIBUS", "BUS", "LUXURY"]).default("SEDAN"),
  vehicleMake: z.string().trim().max(60).optional(),
  vehicleModel: z.string().trim().max(60).optional(),
  vehicleYear: z.coerce.number().int().min(1990).max(2035).optional(),
  passengerCapacity: z.coerce.number().int().min(1).max(100).default(3),
  luggageCapacity: z.coerce.number().int().min(0).max(100).default(2),
  vehicleDescription: z.string().trim().max(1000).optional(),
  vehicleDailyRate: z.coerce.number().positive().max(100000).optional(),
}).superRefine((value, ctx) => {
  if (value.hasVehicle && (!value.vehicleMake || !value.vehicleModel || !value.vehicleDailyRate)) {
    ctx.addIssue({ code: "custom", message: "Add the vehicle make, model and daily car fee, or switch off the private-car option." });
  }
});

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    const data = schema.parse(await request.json());
    const limited = rateLimit(request, "independent-guide-register", 4, 60 * 60_000, data.email);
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
          slug: `${slugify(data.name)}-guide-${Math.random().toString(36).slice(2, 7)}`,
          providerType: "INDEPENDENT_GUIDE",
          description: "Independent local guide provider on Egypt Tour.",
          email: data.email,
          phone: data.phone,
          address: data.address,
          city: data.city,
          licenseNumber: data.licenseNumber,
          status: "PENDING",
        },
      });
      await tx.agencyMember.create({
        data: { userId: user.id, agencyId: provider.id, role: "OWNER" },
      });
      const guide = await tx.guideProfile.create({
        data: {
          agencyId: provider.id,
          userId: user.id,
          name: data.name,
          bio: data.bio,
          yearsExperience: data.yearsExperience,
          languages: [...new Set(data.languages)],
          cities: [...new Set(data.cities)],
          pricePerDay: data.pricePerDay,
          currency: "USD",
          status: "PENDING",
          workingDays: {
            create: [...new Set(data.workingDays)].map((weekday) => ({ weekday })),
          },
        },
      });
      if (data.hasVehicle) {
        const vehicle = await tx.vehicle.create({
          data: {
            agencyId: provider.id,
            guideId: guide.id,
            type: data.vehicleType,
            make: data.vehicleMake!,
            model: data.vehicleModel!,
            year: data.vehicleYear,
            passengerCapacity: data.passengerCapacity,
            luggageCapacity: data.luggageCapacity,
            description: data.vehicleDescription,
            status: "PENDING",
          },
        });
        await tx.transportOffering.create({
          data: {
            agencyId: provider.id,
            guideId: guide.id,
            vehicleId: vehicle.id,
            mode: "GUIDE_AS_DRIVER",
            serviceType: "GUIDED_DAY",
            title: "Private guide with own car",
            description: data.vehicleDescription || data.bio,
            city: data.city,
            destinations: [...new Set(data.cities)],
            pricingModel: "PER_DAY",
            price: data.vehicleDailyRate!,
            maxPassengers: data.passengerCapacity,
            maxLuggage: data.luggageCapacity,
            status: "PENDING",
          },
        });
      }
      await tx.auditLog.create({
        data: {
          actorUserId: user.id,
          action: "INDEPENDENT_GUIDE_REGISTERED",
          entityType: "GuideProfile",
          entityId: guide.id,
          agencyId: provider.id,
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
        ? "Your independent guide profile is submitted for review. Verify your email to continue."
        : "Your guide profile is submitted for review. You can continue to your dashboard.",
    }, { status: 201 });
  } catch (error) {
    return errorResponse(error);
  }
}

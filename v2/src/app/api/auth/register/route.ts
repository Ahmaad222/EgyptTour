import { NextResponse } from "next/server";
import { z } from "zod";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { createSession } from "@/lib/auth";
import { errorResponse } from "@/lib/http";
import { assertSameOrigin, rateLimit } from "@/lib/security";
import { isEmailVerificationRequired } from "@/lib/auth-config";
import { hasTransactionalEmailConfiguration, sendVerificationCodeEmail } from "@/lib/email";
import { hasEmailVerificationSecret, issueEmailVerificationCode } from "@/lib/email-verification";

const schema = z.object({
  name: z.string().trim().min(2).max(100),
  email: z.string().trim().pipe(z.email()).transform((value) => value.toLowerCase()),
  password: z.string().min(10).max(100),
  accountType: z.enum(["TOURIST", "GUIDE"]).default("TOURIST"),
  ageYears: z.number().int().min(13).max(120).optional(),
  country: z.string().trim().min(2).max(80).optional(),
  gender: z.enum(["FEMALE", "MALE", "NON_BINARY", "PREFER_NOT_TO_SAY"]).optional(),
  maritalStatus: z.enum(["SINGLE", "MARRIED", "DIVORCED", "WIDOWED", "PREFER_NOT_TO_SAY"]).optional(),
  interests: z.array(z.string().trim().min(1).max(40)).max(20).optional(),
}).superRefine((data, context) => {
  if (data.accountType !== "TOURIST") return;
  if (data.ageYears === undefined) context.addIssue({ code: "custom", path: ["ageYears"], message: "Age is required." });
  if (!data.country) context.addIssue({ code: "custom", path: ["country"], message: "Country is required." });
  if (!data.gender) context.addIssue({ code: "custom", path: ["gender"], message: "Gender is required." });
  if (!data.maritalStatus) context.addIssue({ code: "custom", path: ["maritalStatus"], message: "Marital status is required." });
  if (!data.interests?.length) context.addIssue({ code: "custom", path: ["interests"], message: "Choose at least one interest." });
});

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    const data = schema.parse(await request.json());
    const limited = rateLimit(request, "auth-register", 5, 15 * 60_000, data.email);
    if (limited) return limited;

    const requiresEmailVerification = isEmailVerificationRequired();
    if (requiresEmailVerification && process.env.NODE_ENV === "production" && (!hasTransactionalEmailConfiguration() || !hasEmailVerificationSecret())) {
      return NextResponse.json(
        { error: "Email verification is not configured yet. Please contact the platform administrator." },
        { status: 503 },
      );
    }

    const { password, accountType, ageYears, country, gender, maritalStatus, interests = [], ...userData } = data;
    const user = await prisma.user.create({
      data: {
        ...userData,
        accountType,
        passwordHash: await bcrypt.hash(password, 12),
        emailVerifiedAt: requiresEmailVerification ? null : new Date(),
        profile: {
          create: accountType === "TOURIST"
            ? { ageYears, country, gender, maritalStatus, interests }
            : {},
        },
        ...(accountType === "GUIDE" ? {
          guideProfiles: {
            create: {
              name: userData.name,
              bio: "",
              yearsExperience: 0,
              languages: [],
              cities: [],
              pricePerDay: 0,
              status: "PENDING",
            },
          },
        } : {}),
      },
      select: { id: true, name: true, email: true, accountType: true },
    });

    if (requiresEmailVerification) {
      try {
        const code = await issueEmailVerificationCode(user.id, user.email);
        await sendVerificationCodeEmail({ to: user.email, code });
      } catch (emailError) {
        console.error("[auth] Verification email could not be delivered.", emailError);
        return NextResponse.json(
          {
            error: "Your account was created, but we could not send the verification code. Use Resend code on the verification page.",
            requiresEmailVerification: true,
            user: { email: user.email },
          },
          { status: 503 },
        );
      }
    } else {
      await createSession(user.id);
    }

    return NextResponse.json({
      user,
      requiresEmailVerification,
      message: requiresEmailVerification
        ? "Account created. Enter the six-digit code sent to your email."
        : "Account created. Complete your profile to get started.",
    }, { status: 201 });
  } catch (error) {
    return errorResponse(error);
  }
}

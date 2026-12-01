import { NextResponse } from "next/server";
import { z } from "zod";
import { getSession } from "@/lib/auth";
import { ownedGuide, singleOwnedGuide } from "@/lib/guide-ownership";
import { prisma } from "@/lib/prisma";
import { errorResponse } from "@/lib/http";
import { assertSameOrigin } from "@/lib/security";

const languageSchema = z.object({
  language: z.string().trim().min(2).max(40),
  proficiency: z.enum(["NATIVE", "FLUENT", "ADVANCED", "INTERMEDIATE", "BASIC"]),
});

const profileSchema = z.object({
  name: z.string().trim().min(2).max(100).optional(),
  phone: z.string().trim().max(40).nullable().optional(),
  country: z.string().trim().max(80).nullable().optional(),
  ageYears: z.number().int().min(13).max(120).nullable().optional(),
  dateOfBirth: z.iso.date().nullable().optional(),
  gender: z.enum(["FEMALE", "MALE", "NON_BINARY", "PREFER_NOT_TO_SAY"]).nullable().optional(),
  maritalStatus: z.enum(["SINGLE", "MARRIED", "DIVORCED", "WIDOWED", "PREFER_NOT_TO_SAY"]).nullable().optional(),
  bio: z.string().trim().max(600).nullable().optional(),
  interests: z.array(z.string().trim().min(1).max(40)).max(20).optional(),
  favoritePlaces: z.array(z.string().trim().min(1).max(60)).max(30).optional(),
  languages: z.array(languageSchema).max(15).optional(),
}).strict();

export async function GET() {
  try {
    const session = await getSession();
    if (!session) throw new Error("Unauthorized");
    const [user, profile, languages, guide] = await Promise.all([
      prisma.user.findUnique({ where: { id: session.id }, select: { id: true, name: true, email: true, phone: true, accountType: true, platformRole: true, createdAt: true } }),
      prisma.userProfile.findUnique({ where: { userId: session.id }, select: { country: true, ageYears: true, dateOfBirth: true, gender: true, maritalStatus: true, bio: true, interests: true, favoritePlaces: true, avatarMimeType: true, avatarUpdatedAt: true } }),
      prisma.userLanguage.findMany({ where: { userId: session.id }, select: { language: true, proficiency: true }, orderBy: { language: "asc" } }),
      session.accountType === "GUIDE" ? prisma.guideProfile.findMany({ take: 2, where: { userId: session.id }, select: { id: true, name: true, bio: true, yearsExperience: true, languages: true, languageProficiency: true, cities: true, pricePerDay: true, status: true, documents: { select: { id: true, type: true, fileName: true, createdAt: true }, orderBy: { createdAt: "desc" } } } }).then(singleOwnedGuide) : Promise.resolve(null),
    ]);
    if (!user) throw new Error("Unauthorized");
    return NextResponse.json({
      user,
      profile: profile ?? {},
      languages,
      guide,
      avatarUrl: profile?.avatarMimeType ? "/api/profile/avatar?v=" + (profile.avatarUpdatedAt?.getTime() ?? 0) : null,
    });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function PATCH(request: Request) {
  try {
    assertSameOrigin(request);
    const session = await getSession();
    if (!session) throw new Error("Unauthorized");
    const data = profileSchema.parse(await request.json());

    const userData: { name?: string; phone?: string | null } = {};
    if (data.name !== undefined) userData.name = data.name;
    if (data.phone !== undefined) userData.phone = data.phone;

    await prisma.$transaction(async (tx) => {
      if (Object.keys(userData).length) {
        await tx.user.update({ where: { id: session.id }, data: userData });
      }

      const profileData = {
        ...(data.country !== undefined ? { country: data.country } : {}),
        ...(data.ageYears !== undefined ? { ageYears: data.ageYears } : {}),
        ...(data.dateOfBirth !== undefined ? { dateOfBirth: data.dateOfBirth ? new Date(data.dateOfBirth + "T00:00:00.000Z") : null } : {}),
        ...(data.gender !== undefined ? { gender: data.gender } : {}),
        ...(data.maritalStatus !== undefined ? { maritalStatus: data.maritalStatus } : {}),
        ...(data.bio !== undefined ? { bio: data.bio } : {}),
        ...(data.interests !== undefined ? { interests: data.interests } : {}),
        ...(data.favoritePlaces !== undefined ? { favoritePlaces: data.favoritePlaces } : {}),
      };

      if (Object.keys(profileData).length) {
        await tx.userProfile.upsert({
          where: { userId: session.id },
          create: { userId: session.id, ...profileData },
          update: profileData,
        });
      }

      if (data.languages !== undefined) {
        await tx.userLanguage.deleteMany({ where: { userId: session.id } });
        if (data.languages.length) {
          await tx.userLanguage.createMany({
            data: data.languages.map((item) => ({ userId: session.id, language: item.language, proficiency: item.proficiency })),
          });
        }
        if (session.accountType === "GUIDE") {
          const guide = await ownedGuide(tx, session.id);
          if (!guide) return;
          await tx.guideProfile.update({
            where: { id: guide.id, userId: session.id },
            data: {
              languages: data.languages.map((item) => item.language),
              languageProficiency: data.languages,
            },
          });
        }
      }
    });

    return NextResponse.json({ ok: true, message: "Profile saved successfully." });
  } catch (error) {
    return errorResponse(error);
  }
}

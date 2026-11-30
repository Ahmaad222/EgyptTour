import { NextResponse } from "next/server";
import { z } from "zod";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { createSession, hashToken, randomToken } from "@/lib/auth";
import { errorResponse, slugify } from "@/lib/http";
import { assertSameOrigin, localPreviewOrigin, rateLimit } from "@/lib/security";
const schema = z.object({ ownerName: z.string().trim().min(2).max(100), email: z.string().trim().pipe(z.email()).transform((value) => value.toLowerCase()), password: z.string().min(10).max(100), name: z.string().trim().min(2).max(160), description: z.string().max(2000).optional(), phone: z.string().trim().min(5).max(40), address: z.string().trim().min(3).max(300), city: z.string().trim().min(2).max(100), licenseNumber: z.string().trim().min(3).max(100) });
export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    const data = schema.parse(await request.json());
    const limited = rateLimit(request, "agency-register", 5, 60 * 60_000, data.email);
    if (limited) return limited;
    const rawToken = randomToken();
    const user = await prisma.$transaction(async (tx) => {
      const owner = await tx.user.create({ data: { name: data.ownerName, email: data.email.toLowerCase(), accountType: "AGENCY", passwordHash: await bcrypt.hash(data.password, 12) } });
      const agency = await tx.agency.create({ data: { name: data.name, slug: `${slugify(data.name)}-${Math.random().toString(36).slice(2, 7)}`, description: data.description, phone: data.phone, email: data.email.toLowerCase(), address: data.address, city: data.city, licenseNumber: data.licenseNumber } });
      await tx.agencyMember.create({ data: { userId: owner.id, agencyId: agency.id, role: "OWNER" } });
      await tx.authToken.create({ data: { userId: owner.id, type: "EMAIL_VERIFY", tokenHash: hashToken(rawToken), expiresAt: new Date(Date.now() + 86400000) } });
      await tx.auditLog.create({ data: { actorUserId: owner.id, action: "AGENCY_REGISTERED", entityType: "Agency", entityId: agency.id, agencyId: agency.id } });
      return owner;
    });
    const origin = localPreviewOrigin();
    if (origin) console.info(`[local email preview] Verify ${user.email}: ${origin}/verify?token=${rawToken}`);
    await createSession(user.id);
    return NextResponse.json({ ok: true, message: "Agency created and awaiting Super Admin approval." }, { status: 201 });
  } catch (error) { return errorResponse(error); }
}

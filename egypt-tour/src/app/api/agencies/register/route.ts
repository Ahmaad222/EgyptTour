import { NextResponse } from "next/server";
import { randomInt } from "node:crypto";
import { z } from "zod";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { createSession, hashToken } from "@/lib/auth";
import { sendTransactionalEmail, emailCodeMessage } from "@/lib/email";
import { errorResponse, slugify } from "@/lib/http";
import { assertSameOrigin, rateLimit } from "@/lib/security";
const schema = z.object({ ownerName: z.string().trim().min(2).max(100), email: z.string().trim().pipe(z.email()).transform((value) => value.toLowerCase()), password: z.string().min(10).max(100), name: z.string().trim().min(2).max(160), description: z.string().max(2000).optional(), phone: z.string().trim().min(5).max(40), address: z.string().trim().min(3).max(300), city: z.string().trim().min(2).max(100), licenseNumber: z.string().trim().min(3).max(100) });
export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    const data = schema.parse(await request.json());
    const limited = rateLimit(request, "agency-register", 5, 60 * 60_000, data.email);
    if (limited) return limited;
    const code = String(randomInt(0, 1_000_000)).padStart(6, "0");
    const user = await prisma.$transaction(async (tx) => {
      const owner = await tx.user.create({ data: { name: data.ownerName, email: data.email.toLowerCase(), passwordHash: await bcrypt.hash(data.password, 12) } });
      const agency = await tx.agency.create({ data: { name: data.name, slug: `${slugify(data.name)}-${Math.random().toString(36).slice(2, 7)}`, description: data.description, phone: data.phone, email: data.email.toLowerCase(), address: data.address, city: data.city, licenseNumber: data.licenseNumber } });
      await tx.agencyMember.create({ data: { userId: owner.id, agencyId: agency.id, role: "OWNER" } });
      await tx.authToken.create({ data: { userId: owner.id, type: "EMAIL_VERIFY", tokenHash: hashToken(code), expiresAt: new Date(Date.now() + 10 * 60_000) } });
      await tx.auditLog.create({ data: { actorUserId: owner.id, action: "AGENCY_REGISTERED", entityType: "Agency", entityId: agency.id, agencyId: agency.id } });
      return owner;
    });
    await sendTransactionalEmail({ to: user.email, ...emailCodeMessage(code, "verify") });
    await createSession(user.id);
    return NextResponse.json({ ok: true, requiresEmailVerification: true, message: "Agency created. Enter the verification code sent to your email; your agency will be reviewed by the platform team." }, { status: 201 });
  } catch (error) { return errorResponse(error); }
}

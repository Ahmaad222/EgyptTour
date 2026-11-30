import { NextResponse } from "next/server";
import { z } from "zod";
import bcrypt from "bcryptjs";
import { getSession, createSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { errorResponse } from "@/lib/http";
import { assertSameOrigin, rateLimit } from "@/lib/security";

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    const session = await getSession();
    if (!session) return NextResponse.json({ error: "Sign in before changing your password." }, { status: 401 });

    const { currentPassword, newPassword } = z.object({
      currentPassword: z.string().min(1).max(100),
      newPassword: z.string().min(10).max(100),
    }).parse(await request.json());
    const limited = rateLimit(request, "auth-password-change", 5, 15 * 60_000, session.id);
    if (limited) return limited;

    const user = await prisma.user.findUnique({ where: { id: session.id }, select: { id: true, passwordHash: true } });
    if (!user || !(await bcrypt.compare(currentPassword, user.passwordHash))) {
      return NextResponse.json({ error: "Your current password is incorrect." }, { status: 400 });
    }
    if (await bcrypt.compare(newPassword, user.passwordHash)) {
      return NextResponse.json({ error: "Choose a password different from your current password." }, { status: 400 });
    }

    const passwordHash = await bcrypt.hash(newPassword, 12);
    await prisma.$transaction(async (tx) => {
      await tx.user.update({ where: { id: user.id }, data: { passwordHash } });
      await tx.session.deleteMany({ where: { userId: user.id } });
      await tx.authToken.updateMany({
        where: { userId: user.id, type: "PASSWORD_RESET", usedAt: null },
        data: { usedAt: new Date() },
      });
    });
    await createSession(user.id);
    return NextResponse.json({ ok: true, message: "Password updated. Other active sessions have been signed out." });
  } catch (error) {
    return errorResponse(error);
  }
}

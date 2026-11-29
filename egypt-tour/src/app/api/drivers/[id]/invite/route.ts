import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getSession, ensureVerified, hashToken, randomToken } from "@/lib/auth";
import { sendTransactionalEmail } from "@/lib/email";
import { errorResponse } from "@/lib/http";
import { assertSameOrigin, rateLimit } from "@/lib/security";

const htmlEscapes: Record<string,string> = { "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;" };
const escapeHtml = (value:string) => value.replace(/[&<>"']/g, (character) => htmlEscapes[character] ?? character);

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    assertSameOrigin(request);
    const session = await getSession();
    if (!session) throw new Error("Unauthorized");
    ensureVerified(session);
    const { id } = await context.params;
    const { email } = z.object({ email: z.string().trim().pipe(z.email()).transform((value) => value.toLowerCase()) }).parse(await request.json());
    const limited = rateLimit(request, "driver-invite", 10, 60 * 60_000, session.id);
    if (limited) return limited;
    const driver = await prisma.driverProfile.findUnique({ where: { id }, include: { agency: true } });
    if (!driver) throw new Error("Driver profile not found.");
    if (!session.memberships.some((member) => member.agencyId === driver.agencyId && member.role === "OWNER")) throw new Error("Only the provider owner can invite a driver to manage their own account.");
    if (driver.userId) throw new Error("This driver profile is already linked to an account.");
    const invitee = await prisma.user.findUnique({ where: { email } });
    if (!invitee || !invitee.emailVerifiedAt || !invitee.isActive) throw new Error("The driver must create an active Egypt Tour account and verify the same email before accepting an invitation.");
    const pending = await prisma.driverInvitation.findFirst({ where: { driverId: id, acceptedAt: null, expiresAt: { gt: new Date() } } });
    if (pending) throw new Error("A valid invitation has already been sent for this driver profile.");
    const rawToken = randomToken();
    const invitation = await prisma.$transaction(async (tx) => {
      const created = await tx.driverInvitation.create({ data: { driverId: id, agencyId: driver.agencyId, email, tokenHash: hashToken(rawToken), expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60_000), createdByUserId: session.id } });
      await tx.auditLog.create({ data: { actorUserId: session.id, action: "DRIVER_ACCOUNT_INVITED", entityType: "DriverInvitation", entityId: created.id, agencyId: driver.agencyId, metadata: { driverId: id, email } } });
      return created;
    });
    const inviteUrl = `${process.env.APP_ORIGIN || new URL(request.url).origin}/driver-invite?token=${encodeURIComponent(rawToken)}`;
    let emailSent = false;
    try {
      await sendTransactionalEmail({
        to: email,
        subject: "Your Egypt Tour driver account invitation",
        text: `${driver.agency.name} invited you to manage your driver profile. Sign in to your verified Egypt Tour account and accept within 7 days: ${inviteUrl}`,
        html: `<div style="font-family:Arial,sans-serif;max-width:560px;margin:auto;color:#202020"><h1>Egypt Tour</h1><p><strong>${escapeHtml(driver.agency.name)}</strong> invited you to manage the driver profile <strong>${escapeHtml(driver.name)}</strong>.</p><p>Sign in with this email address, then accept the invitation. The link expires in 7 days.</p><p><a href="${inviteUrl}">Review driver invitation</a></p><p>If you were not expecting this invitation, ignore this email.</p></div>`,
      });
      emailSent = true;
    } catch {
      await prisma.auditLog.create({ data: { actorUserId: session.id, action: "DRIVER_INVITATION_EMAIL_FAILED", entityType: "DriverInvitation", entityId: invitation.id, agencyId: driver.agencyId } });
    }
    return NextResponse.json({
      ok: true,
      invitationId: invitation.id,
      inviteUrl,
      emailSent,
      message: emailSent
        ? `Invitation sent to ${email}. It expires in 7 days.`
        : "Email delivery is unavailable. Copy the secure invitation link and share it with the verified driver account.",
    }, { status: 201 });
  } catch (error) { return errorResponse(error); }
}

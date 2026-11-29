import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getSession, ensureVerified, hashToken, randomToken } from "@/lib/auth";
import { sendTransactionalEmail } from "@/lib/email";
import { errorResponse } from "@/lib/http";
import { assertSameOrigin, rateLimit } from "@/lib/security";

const htmlEscapes: Record<string, string> = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
const escapeHtml = (value: string) => value.replace(/[&<>"']/g, (character) => htmlEscapes[character] ?? character);

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    assertSameOrigin(request);
    const session = await getSession();
    if (!session) throw new Error("Unauthorized");
    ensureVerified(session);
    const { id } = await context.params;
    const { email } = z.object({ email: z.string().trim().pipe(z.email()).transform((value) => value.toLowerCase()) }).parse(await request.json());
    const limited = rateLimit(request, "guide-invite", 10, 60 * 60_000, session.id);
    if (limited) return limited;

    const guide = await prisma.guideProfile.findUnique({ where: { id }, include: { agency: true } });
    if (!guide) throw new Error("Guide profile not found.");
    if (!session.memberships.some((member) => member.agencyId === guide.agencyId && member.role === "OWNER")) throw new Error("Only the provider owner can invite a guide to manage their own account.");
    if (guide.userId) throw new Error("This guide profile is already linked to an account.");

    const invitee = await prisma.user.findUnique({ where: { email } });
    if (!invitee) throw new Error("The guide must create an Egypt Tour account first, then verify their email before you can invite them.");
    if (!invitee.emailVerifiedAt || !invitee.isActive) throw new Error("The guide must verify their email and have an active account before accepting an invitation.");
    const pending = await prisma.guideInvitation.findFirst({ where: { guideId: id, acceptedAt: null, expiresAt: { gt: new Date() } } });
    if (pending) throw new Error("A valid invitation has already been sent for this guide profile.");

    const rawToken = randomToken();
    const invitation = await prisma.$transaction(async (tx) => {
      const created = await tx.guideInvitation.create({
        data: {
          guideId: id,
          agencyId: guide.agencyId,
          email,
          tokenHash: hashToken(rawToken),
          expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60_000),
          createdByUserId: session.id,
        },
      });
      await tx.auditLog.create({
        data: {
          actorUserId: session.id,
          action: "GUIDE_ACCOUNT_INVITED",
          entityType: "GuideInvitation",
          entityId: created.id,
          agencyId: guide.agencyId,
          metadata: { guideId: id, email },
        },
      });
      return created;
    });

    const origin = process.env.APP_ORIGIN || new URL(request.url).origin;
    const inviteUrl = `${origin}/guide-invite?token=${encodeURIComponent(rawToken)}`;
    const guideName = escapeHtml(guide.name);
    const providerName = escapeHtml(guide.agency.name);
    try {
      await sendTransactionalEmail({
        to: email,
        subject: "Your Egypt Tour guide account invitation",
        text: `${providerName} invited you to manage your guide profile for ${guide.name}. Sign in to your verified Egypt Tour account and accept the invitation within 7 days: ${inviteUrl}`,
        html: `<div style="font-family:Arial,sans-serif;max-width:560px;margin:auto;color:#202020"><h1>Egypt Tour</h1><p><strong>${providerName}</strong> invited you to manage the guide profile <strong>${guideName}</strong>.</p><p>Sign in to the Egypt Tour account registered with this email address, then accept the invitation. The link expires in 7 days.</p><p><a href="${inviteUrl}" style="display:inline-block;padding:13px 20px;background:#173f35;color:#fff;text-decoration:none">Review guide invitation</a></p><p>If you were not expecting this invitation, you can ignore this email.</p></div>`,
      });
    } catch (mailError) {
      await prisma.$transaction(async (tx) => {
        await tx.guideInvitation.delete({ where: { id: invitation.id } });
        await tx.auditLog.create({ data: { actorUserId: session.id, action: "GUIDE_INVITATION_DELIVERY_FAILED", entityType: "GuideInvitation", entityId: invitation.id, agencyId: guide.agencyId } });
      });
      throw mailError;
    }

    return NextResponse.json({ ok: true, invitationId: invitation.id, message: `Invitation sent to ${email}. It expires in 7 days.` }, { status: 201 });
  } catch (error) {
    return errorResponse(error);
  }
}

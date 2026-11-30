type VerificationEmailInput = { to: string; code: string };
type PasswordResetEmailInput = { to: string; resetUrl: string };
type GuideInvitationEmailInput = { to: string; inviteUrl: string; guideName: string; agencyName: string };

export function hasTransactionalEmailConfiguration(): boolean {
  return Boolean(process.env.RESEND_API_KEY?.trim() && process.env.EMAIL_FROM?.trim());
}

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (character) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  })[character] || character);
}

async function deliverEmail(input: { to: string; subject: string; text: string; html: string; localPreview: string }): Promise<void> {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  const from = process.env.EMAIL_FROM?.trim();
  if (!apiKey || !from) {
    if (process.env.NODE_ENV !== "production" || process.env.VERCEL_ENV === "preview") {
      console.info(input.localPreview);
      return;
    }
    throw new Error("Transactional email is not configured. Set RESEND_API_KEY and EMAIL_FROM.");
  }

  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from, to: [input.to], subject: input.subject, text: input.text, html: input.html }),
  });
  if (!response.ok) throw new Error(`Email delivery failed with status ${response.status}.`);
}

export async function sendVerificationCodeEmail({ to, code }: VerificationEmailInput): Promise<void> {
  await deliverEmail({
    to,
    subject: "Your Egypt Tour verification code",
    text: `Your Egypt Tour verification code is ${code}. It expires in 10 minutes. If you did not create an account, you can ignore this email.`,
    html: `<div style="font-family:Arial,sans-serif;max-width:520px;margin:auto;color:#20372f"><p style="letter-spacing:.16em;text-transform:uppercase;font-size:12px">EGYPT TOUR</p><h1 style="font-size:24px">Verify your email</h1><p>Enter this code in Egypt Tour to verify your account:</p><p style="font-size:32px;font-weight:700;letter-spacing:8px;padding:16px 20px;background:#f1f3ed;display:inline-block;border-radius:8px">${code}</p><p>This code expires in 10 minutes. If you did not create an account, you can ignore this email.</p></div>`,
    localPreview: `[Egypt Tour local email preview] Verification code for ${to}: ${code}`,
  });
}

export async function sendAdminLoginCodeEmail({ to, code }: VerificationEmailInput): Promise<void> {
  await deliverEmail({
    to,
    subject: "Your Egypt Tour administrator sign-in code",
    text: `Your administrator sign-in code is ${code}. It expires in 10 minutes and can be used once. If you did not attempt to sign in, change your password and contact the platform owner.`,
    html: `<div style="font-family:Arial,sans-serif;max-width:520px;margin:auto;color:#20372f"><p style="letter-spacing:.16em;text-transform:uppercase;font-size:12px">EGYPT TOUR · ADMIN</p><h1 style="font-size:24px">Administrator sign-in</h1><p>Use this one-time code to finish signing in:</p><p style="font-size:32px;font-weight:700;letter-spacing:8px;padding:16px 20px;background:#f1f3ed;display:inline-block;border-radius:8px">${code}</p><p>This code expires in 10 minutes. If you did not attempt to sign in, change your password and contact the platform owner.</p></div>`,
    localPreview: `[Egypt Tour local email preview] Admin sign-in code for ${to}: ${code}`,
  });
}

export async function sendPasswordResetEmail({ to, resetUrl }: PasswordResetEmailInput): Promise<void> {
  const safeUrl = escapeHtml(resetUrl);
  await deliverEmail({
    to,
    subject: "Reset your Egypt Tour password",
    text: `We received a request to reset your Egypt Tour password. Use this link within one hour: ${resetUrl}. If you did not request this, ignore this email.`,
    html: `<div style="font-family:Arial,sans-serif;max-width:520px;margin:auto;color:#20372f"><p style="letter-spacing:.16em;text-transform:uppercase;font-size:12px">EGYPT TOUR</p><h1 style="font-size:24px">Reset your password</h1><p>We received a request to reset your password. This link expires in one hour and can only be used once.</p><p><a href="${safeUrl}" style="display:inline-block;padding:13px 20px;background:#20372f;color:#fff;text-decoration:none;border-radius:6px">Reset password</a></p><p>If you did not request a password reset, you can ignore this email.</p></div>`,
    localPreview: `[Egypt Tour local email preview] Password reset link for ${to}: ${resetUrl}`,
  });
}

export async function sendGuideInvitationEmail({ to, inviteUrl, guideName, agencyName }: GuideInvitationEmailInput): Promise<void> {
  const safeUrl = escapeHtml(inviteUrl);
  const safeGuide = escapeHtml(guideName);
  const safeAgency = escapeHtml(agencyName);
  await deliverEmail({
    to,
    subject: `Invitation to join ${agencyName} on Egypt Tour`,
    text: `${guideName}, ${agencyName} invited you to link your tour guide account. Accept the invitation within 7 days: ${inviteUrl}`,
    html: `<div style="font-family:Arial,sans-serif;max-width:520px;margin:auto;color:#20372f"><p style="letter-spacing:.16em;text-transform:uppercase;font-size:12px">EGYPT TOUR</p><h1 style="font-size:24px">You're invited to join ${safeAgency}</h1><p>Hello ${safeGuide},</p><p>${safeAgency} invited you to link your Egypt Tour guide account with its guide profile. Sign in using this email address and accept the invitation within 7 days.</p><p><a href="${safeUrl}" style="display:inline-block;padding:13px 20px;background:#20372f;color:#fff;text-decoration:none;border-radius:6px">Review invitation</a></p><p>If you were not expecting this invitation, you can ignore this email.</p></div>`,
    localPreview: `[Egypt Tour local email preview] Guide invitation for ${to}: ${inviteUrl}`,
  });
}

export async function sendEmailChangeConfirmationEmail({ to, confirmUrl }: { to: string; confirmUrl: string }): Promise<void> {
  const safeUrl = escapeHtml(confirmUrl);
  await deliverEmail({
    to,
    subject: "Confirm your new Egypt Tour email address",
    text: `Confirm this email address for your Egypt Tour account within one hour: ${confirmUrl}. If you did not request this change, ignore this email and keep using your current address.`,
    html: `<div style="font-family:Arial,sans-serif;max-width:520px;margin:auto;color:#20372f"><p style="letter-spacing:.16em;text-transform:uppercase;font-size:12px">EGYPT TOUR</p><h1 style="font-size:24px">Confirm your new email</h1><p>Confirm this address for your Egypt Tour account. The link expires in one hour and can only be used once.</p><p><a href="${safeUrl}" style="display:inline-block;padding:13px 20px;background:#20372f;color:#fff;text-decoration:none;border-radius:6px">Confirm email address</a></p><p>Your current email remains unchanged until you confirm. If you did not request this change, ignore this email.</p></div>`,
    localPreview: `[Egypt Tour local email preview] Email change confirmation for ${to}: ${confirmUrl}`,
  });
}

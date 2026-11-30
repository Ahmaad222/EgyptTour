type RuntimeEnvironment = { vercelEnv?: string; nodeEnv?: string };

export function isEmailVerificationRequired(
  value: string | undefined = process.env.EMAIL_VERIFICATION_REQUIRED,
  environment: RuntimeEnvironment = { vercelEnv: process.env.VERCEL_ENV, nodeEnv: process.env.NODE_ENV },
): boolean {
  if (value !== undefined) return value.trim().toLowerCase() === "true";

  // Production deployments require verified email by default. Vercel Preview
  // remains usable before the transactional email provider is configured.
  if (environment.vercelEnv === "preview") return false;
  return environment.vercelEnv === "production" || environment.nodeEnv === "production";
}

export function isAdminEmailOtpRequired(
  value: string | undefined = process.env.ADMIN_EMAIL_OTP_REQUIRED,
  environment: RuntimeEnvironment = { vercelEnv: process.env.VERCEL_ENV, nodeEnv: process.env.NODE_ENV },
): boolean {
  if (value !== undefined) return value.trim().toLowerCase() === "true";
  if (environment.vercelEnv === "preview") return false;
  return environment.vercelEnv === "production" || environment.nodeEnv === "production";
}

export function isEmailVerificationRequired(
  value: string | undefined = process.env.EMAIL_VERIFICATION_REQUIRED,
): boolean {
  return value?.trim().toLowerCase() === "true";
}

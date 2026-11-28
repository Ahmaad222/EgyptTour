import { Header } from "@/components/header";
import { PasswordResetForm } from "@/components/password-reset-form";
import { getLocale } from "@/lib/locale";
import { t } from "@/lib/i18n";

export const instant = false;

export default async function ForgotPage() {
  const locale = await getLocale();
  return <><Header/><main className="page-shell"><p className="eyebrow">{t(locale, "auth.recoveryEyebrow")}</p><h1 className="page-title">{t(locale, "auth.resetPassword")}</h1><PasswordResetForm mode="request" locale={locale}/></main></>;
}

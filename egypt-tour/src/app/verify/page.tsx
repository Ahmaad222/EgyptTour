import { Header } from "@/components/header";
import { VerifyForm } from "@/components/verify-form";
import { getLocale } from "@/lib/locale";
import { t } from "@/lib/i18n";

export const instant = false;

export default async function VerifyPage({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  const [{ token }, locale] = await Promise.all([searchParams, getLocale()]);
  return <><Header/><main className="page-shell"><p className="eyebrow">{t(locale, "auth.verifyEyebrow")}</p><h1 className="page-title">{t(locale, "auth.verifyAccount")}</h1><VerifyForm token={token} locale={locale}/></main></>;
}

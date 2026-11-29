import Link from "next/link";
import { Header } from "@/components/header";
import { AuthForm } from "@/components/auth-form";
import { getLocale } from "@/lib/locale";
import { t } from "@/lib/i18n";

export const instant = false;

export default async function RegisterPage() {
  const locale = await getLocale();
  return <><Header/><main className="auth-wrap"><div className="auth-art"><h2>{locale === "ar" ? "ابدأ رحلتك بفضول.\nواكتشف حكايات جديدة." : <>Come curious.<br/>Leave connected.</>}</h2></div><section className="auth-content"><p className="eyebrow">{locale === "ar" ? "ابدأ رحلتك" : "START YOUR JOURNEY"}</p><h1>{t(locale, "auth.createAccount")}</h1><p className="page-intro">{t(locale, "auth.registerIntro")} <Link href="/register/agency">{t(locale, "auth.agencyRegister")}</Link>.</p><AuthForm mode="register" locale={locale}/><p className="auth-foot">{t(locale, "auth.alreadyAccount")} <Link href="/login">{t(locale, "auth.login")}</Link></p></section></main></>;
}

import Link from "next/link";
import { Header } from "@/components/header";
import { AuthForm } from "@/components/auth-form";
import { getLocale } from "@/lib/locale";
import { t } from "@/lib/i18n";

export const instant = false;

export default async function LoginPage() {
  const locale = await getLocale();
  return <><Header/><main className="auth-wrap"><div className="auth-art"><h2>{locale === "ar" ? <>طريقك إلى<br/>اكتشاف جديد.</> : <>Find your way<br/>to wonder.</>}</h2></div><section className="auth-content"><p className="eyebrow">{t(locale, "auth.welcome")}</p><h1>{t(locale, "auth.login")}</h1><p className="page-intro">{t(locale, "auth.nextStory")}</p><AuthForm mode="login" locale={locale}/><p className="auth-foot">{t(locale, "auth.newHere")} <Link href="/register">{t(locale, "auth.createAccount")}</Link></p><p className="auth-foot"><Link href="/forgot-password">{t(locale, "auth.forgot")}</Link></p></section></main></>;
}

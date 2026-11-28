import Link from "next/link";
import { Suspense } from "react";
import { getSession } from "@/lib/auth";
import { getLocale } from "@/lib/locale";
import { LanguageSwitcher } from "@/components/language-switcher";
import { MobileNavigation } from "@/components/mobile-navigation";
import { PrimaryNavigation } from "@/components/primary-navigation";

export function Header() {
  return (
    <Suspense fallback={<header className="site-header"><Link className="brand" href="/">Egypt<span>Tour</span></Link></header>}>
      <HeaderContent />
    </Suspense>
  );
}

async function HeaderContent() {
  const [user, locale] = await Promise.all([getSession(), getLocale()]);
  return (
    <header className="site-header">
      <div className="header-inner">
        <Link className="brand" href="/" aria-label="Egypt Tour home">Egypt<span>Tour</span></Link>
        <PrimaryNavigation locale={locale} />
        <div className="header-actions">
          <LanguageSwitcher locale={locale} />
          {user ? <>
            <span className="hello">Hello, {user.name.split(" ")[0]}</span>
            <Link className="button button-dark header-cta" href="/dashboard">{locale === "ar" ? "لوحة التحكم" : "Your dashboard"}</Link>
          </> : <>
            <Link className="login-link" href="/login">{locale === "ar" ? "تسجيل الدخول" : "Log in"}</Link>
            <Link className="button button-dark header-cta" href="/register">{locale === "ar" ? "انضم إلى إيجيبت تور" : "Join Egypt Tour"} <span aria-hidden="true">↗</span></Link>
          </>}
        </div>
        <MobileNavigation authenticated={Boolean(user)} locale={locale} />
      </div>
    </header>
  );
}

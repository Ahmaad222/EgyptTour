"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { LanguageSwitcher } from "@/components/language-switcher";
import { t, type Locale } from "@/lib/i18n";

export function MobileNavigation({ authenticated, locale }: { authenticated: boolean; locale: Locale }) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();

  useEffect(() => {
    function closeOnEscape(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }
    document.addEventListener("keydown", closeOnEscape);
    return () => document.removeEventListener("keydown", closeOnEscape);
  }, []);

  const close = () => setOpen(false);
  return (
    <div className="mobile-navigation">
      <button className="menu-toggle" type="button" aria-label={t(locale, open ? "nav.closeMenu" : "nav.openMenu")} aria-expanded={open} aria-controls="mobile-menu" onClick={() => setOpen((value) => !value)}>
        <span /><span />
      </button>
      <nav id="mobile-menu" className={`mobile-menu${open ? " is-open" : ""}`} aria-label={locale === "ar" ? "قائمة الموقع" : "Mobile navigation"} inert={!open}>
        <Link href="/tours" aria-current={pathname.startsWith("/tours") ? "page" : undefined} onClick={close}>{t(locale, "nav.tours")}</Link>
        <Link href="/guides" aria-current={pathname.startsWith("/guides") ? "page" : undefined} onClick={close}>{t(locale, "nav.guides")}</Link>
        <Link href="/destinations" aria-current={pathname.startsWith("/destinations") ? "page" : undefined} onClick={close}>{t(locale, "nav.destinations")}</Link>
        {authenticated ? <Link href="/dashboard" onClick={close}>{t(locale, "nav.dashboard")}</Link> : <>
          <Link href="/login" onClick={close}>{t(locale, "nav.login")}</Link>
          <Link className="mobile-menu-cta" href="/register" onClick={close}>{t(locale, "nav.join")} <span aria-hidden="true">↗</span></Link>
        </>}
        <div className="mobile-menu-language"><span>{t(locale, "nav.language")}</span><LanguageSwitcher locale={locale} /></div>
      </nav>
    </div>
  );
}

"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { t, type Locale } from "@/lib/i18n";

const links = [
  { href: "/tours", key: "nav.tours" as const },
  { href: "/guides", key: "nav.guides" as const },
  { href: "/destinations", key: "nav.destinations" as const },
];

export function PrimaryNavigation({ locale }: { locale: Locale }) {
  const pathname = usePathname();
  return (
    <nav className="desktop-nav" aria-label={locale === "ar" ? "التنقل الرئيسي" : "Main navigation"}>
      {links.map((link) => {
        const active = pathname === link.href || pathname.startsWith(`${link.href}/`);
        return <Link aria-current={active ? "page" : undefined} className={active ? "is-active" : undefined} href={link.href} key={link.href}>{t(locale, link.key)}</Link>;
      })}
    </nav>
  );
}

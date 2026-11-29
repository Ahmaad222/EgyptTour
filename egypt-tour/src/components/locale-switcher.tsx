"use client";

import { useRouter } from "next/navigation";

export function LocaleSwitcher({ locale }: { locale: "en" | "ar" }) {
  const router = useRouter();
  function toggle() {
    const next = locale === "en" ? "ar" : "en";
    document.cookie = `et_locale=${next}; Path=/; Max-Age=31536000; SameSite=Lax`;
    router.refresh();
  }
  return <button className="locale-switcher" type="button" onClick={toggle} aria-label={locale === "en" ? "Switch to Arabic" : "Switch to English"}>
    {locale === "en" ? "العربية" : "English"}
  </button>;
}

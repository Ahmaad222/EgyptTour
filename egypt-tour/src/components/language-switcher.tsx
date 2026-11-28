"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { Locale } from "@/lib/i18n";

export function LanguageSwitcher({ locale }: { locale: Locale }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function selectLocale(nextLocale: Locale) {
    if (nextLocale === locale || busy) return;
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/locale", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ locale: nextLocale }),
      });
      if (!response.ok) throw new Error("Language could not be changed.");
      router.refresh();
    } catch {
      setError("Please try changing the language again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="language-switcher-wrap">
      <div className="language-switcher" role="group" aria-label={locale === "ar" ? "اختيار اللغة" : "Choose language"}>
        <button type="button" onClick={() => void selectLocale("en")} aria-pressed={locale === "en"} disabled={busy}>EN</button>
        <span aria-hidden="true" />
        <button type="button" onClick={() => void selectLocale("ar")} aria-pressed={locale === "ar"} disabled={busy}>العربية</button>
      </div>
      {error && <span className="language-switcher-error" role="status">{error}</span>}
    </div>
  );
}

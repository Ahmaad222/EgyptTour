"use client";

import { useState } from "react";
import { t, type Locale } from "@/lib/i18n";

export function DiscoverySearch({ cities, languages, locale = "en" }: { cities: string[]; languages: string[]; locale?: Locale }) {
  const [mode, setMode] = useState<"tours" | "guides">("tours");
  return (
    <div className="discovery-search">
      <div className="search-tabs" role="tablist" aria-label={locale === "ar" ? "اختر ما تريد البحث عنه" : "Choose what to find"}>
        <button type="button" role="tab" aria-selected={mode === "tours"} className={mode === "tours" ? "is-selected" : ""} onClick={() => setMode("tours")}>{t(locale, "search.tours")}</button>
        <button type="button" role="tab" aria-selected={mode === "guides"} className={mode === "guides" ? "is-selected" : ""} onClick={() => setMode("guides")}>{t(locale, "search.guides")}</button>
      </div>
      <form className="search-form" action={mode === "tours" ? "/tours" : "/guides"} method="get">
        <label className="search-field"><span>{t(locale, "search.destination")}</span>
          <select name="city" defaultValue="">
            <option value="">{t(locale, "search.allEgypt")}</option>
            {cities.map((city) => <option key={city} value={city}>{city}</option>)}
          </select>
        </label>
        {mode === "guides" && <label className="search-field"><span>{t(locale, "search.language")}</span>
          <select name="language" defaultValue=""><option value="">{t(locale, "search.anyLanguage")}</option>{languages.map((language) => <option key={language} value={language}>{language}</option>)}</select>
        </label>}
        <button className="button button-dark search-submit" type="submit">{mode === "tours" ? t(locale, "home.exploreJourneys") : t(locale, "search.submitGuides")}<span aria-hidden="true">↗</span></button>
      </form>
    </div>
  );
}

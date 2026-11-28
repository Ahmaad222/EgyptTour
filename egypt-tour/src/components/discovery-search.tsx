"use client";

import { useState } from "react";

export function DiscoverySearch({ cities, languages }: { cities: string[]; languages: string[] }) {
  const [mode, setMode] = useState<"tours" | "guides">("tours");
  return (
    <div className="discovery-search">
      <div className="search-tabs" role="tablist" aria-label="Choose what to find">
        <button type="button" role="tab" aria-selected={mode === "tours"} className={mode === "tours" ? "is-selected" : ""} onClick={() => setMode("tours")}>Explore tours</button>
        <button type="button" role="tab" aria-selected={mode === "guides"} className={mode === "guides" ? "is-selected" : ""} onClick={() => setMode("guides")}>Find a guide</button>
      </div>
      <form className="search-form" action={mode === "tours" ? "/tours" : "/guides"} method="get">
        <label className="search-field"><span>DESTINATION</span>
          <select name="city" defaultValue="">
            <option value="">All Egypt</option>
            {cities.map((city) => <option key={city} value={city}>{city}</option>)}
          </select>
        </label>
        {mode === "guides" && <label className="search-field"><span>LANGUAGE</span>
          <select name="language" defaultValue=""><option value="">Any language</option>{languages.map((language) => <option key={language} value={language}>{language}</option>)}</select>
        </label>}
        <button className="button button-dark search-submit" type="submit">{mode === "tours" ? "Explore journeys" : "Search guides"}<span aria-hidden="true">↗</span></button>
      </form>
    </div>
  );
}

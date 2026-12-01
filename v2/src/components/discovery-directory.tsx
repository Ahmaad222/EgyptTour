"use client";

import Link from "next/link";
import { useState } from "react";
import { egyptAttractions, egyptCities, egyptRegions } from "@/lib/egypt-discovery";

type TabKey = "attractions" | "tours" | "things" | "regions" | "destinations";

const tabs: { key: TabKey; label: string }[] = [
  { key: "attractions", label: "Top Attractions in Egypt" },
  { key: "tours", label: "Tours in Egypt" },
  { key: "things", label: "Things to do in Egypt" },
  { key: "regions", label: "Regions in Egypt" },
  { key: "destinations", label: "Top destinations" },
];

function catalogCity(label: string) {
  if (label === "Cairo" || label === "Giza") return "Cairo & Giza";
  if (label === "Nubian Village Aswan") return "Aswan";
  return label.replace(/ Tours$/, "");
}

function hrefFor(key: TabKey, label: string) {
  if (key === "attractions") return `/things-to-do?q=${encodeURIComponent(label)}`;
  if (key === "tours") return `/tours?city=${encodeURIComponent(catalogCity(label))}`;
  if (key === "destinations") return `/destinations?city=${encodeURIComponent(catalogCity(label))}`;
  if (key === "things") return `/things-to-do?city=${encodeURIComponent(label)}`;
  return `/destinations?region=${encodeURIComponent(label)}`;
}

export function DiscoveryDirectory() {
  const [active, setActive] = useState<TabKey>("attractions");
  const activeIndex = tabs.findIndex((tab) => tab.key === active);
  const items = active === "attractions"
    ? egyptAttractions.map((item) => ({ label: item.name, href: hrefFor(active, item.name) }))
    : active === "regions"
      ? egyptRegions.map((item) => ({ label: item.name, href: hrefFor(active, item.name) }))
      : egyptCities.map((city) => ({
          label: active === "tours" ? `${city} Tours` : active === "things" ? `Things to do in ${city}` : city,
          href: hrefFor(active, city),
        }));

  return <section className="discovery-directory" aria-label="Explore Egypt categories">
    <div className="discovery-directory__top">
      <div className="discovery-directory__tabs" role="tablist" aria-label="Egypt discovery categories">
        {tabs.map((tab) => <button key={tab.key} type="button" role="tab" aria-selected={active === tab.key} className={`discovery-directory__tab${active === tab.key ? " is-active" : ""}`} onClick={() => setActive(tab.key)}>{tab.label}</button>)}
      </div>
      <div className="discovery-directory__arrows">
        <button type="button" aria-label="Previous category" onClick={() => setActive(tabs[(activeIndex - 1 + tabs.length) % tabs.length].key)}>‹</button>
        <button type="button" aria-label="Next category" onClick={() => setActive(tabs[(activeIndex + 1) % tabs.length].key)}>›</button>
      </div>
    </div>
    <div className="discovery-directory__items" role="tabpanel">
      {items.map((item, index) => <Link href={item.href} className="discovery-directory__item" key={`${active}-${item.label}`}>
        <span>{index + 1}</span><strong>{item.label}</strong>
      </Link>)}
    </div>
  </section>;
}

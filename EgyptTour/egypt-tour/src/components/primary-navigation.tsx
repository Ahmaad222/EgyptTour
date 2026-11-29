"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const links = [
  { href: "/tours", label: "Explore tours" },
  { href: "/guides", label: "Find guides" },
  { href: "/transfers", label: "Cars & transfers" },
  { href: "/destinations", label: "Destinations" },
];

export function PrimaryNavigation() {
  const pathname = usePathname();
  return <nav className="desktop-nav" aria-label="Main navigation">{links.map((link) => {
    const active = pathname === link.href || pathname.startsWith(`${link.href}/`);
    return <Link aria-current={active ? "page" : undefined} className={active ? "is-active" : undefined} href={link.href} key={link.href}>{link.label}</Link>;
  })}</nav>;
}

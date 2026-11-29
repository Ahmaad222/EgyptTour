"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { LocaleSwitcher } from "@/components/locale-switcher";

export function MobileNavigation({ authenticated, isAdmin, locale }: { authenticated: boolean; isAdmin: boolean; locale: "en" | "ar" }) {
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
      <button className="menu-toggle" type="button" aria-label={open ? "Close navigation" : "Open navigation"} aria-expanded={open} aria-controls="mobile-menu" onClick={() => setOpen((value) => !value)}>
        <span /><span />
      </button>
      <nav id="mobile-menu" className={`mobile-menu${open ? " is-open" : ""}`} aria-label="Mobile navigation" inert={!open}>
        <Link href="/tours" aria-current={pathname.startsWith("/tours") ? "page" : undefined} onClick={close}>Explore tours</Link>
        <Link href="/guides" aria-current={pathname.startsWith("/guides") ? "page" : undefined} onClick={close}>Find guides</Link>
        <Link href="/transfers" aria-current={pathname.startsWith("/transfers") ? "page" : undefined} onClick={close}>Cars & transfers</Link>
        <Link href="/destinations" aria-current={pathname.startsWith("/destinations") ? "page" : undefined} onClick={close}>Destinations</Link>
        {authenticated ? <><Link href="/dashboard" onClick={close}>Your dashboard</Link>{isAdmin && <Link href="/admin" onClick={close}>Admin CMS</Link>}</> : <>
          <Link href="/login" onClick={close}>Log in</Link>
          <Link className="mobile-menu-cta" href="/register" onClick={close}>Join Egypt Tour <span aria-hidden="true">↗</span></Link>
        </>}
        <LocaleSwitcher locale={locale}/>
      </nav>
    </div>
  );
}

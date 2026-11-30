import Link from "next/link";
import { Suspense } from "react";
import { getSession } from "@/lib/auth";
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
  const user = await getSession();
  return (
    <header className="site-header">
      <div className="header-inner">
        <Link className="brand" href="/" aria-label="Egypt Tour home">Egypt<span>Tour</span></Link>
        <PrimaryNavigation />
        <div className="header-actions">
          {user ? <>
            <span className="hello">Hello, {user.name.split(" ")[0]}</span>
            <Link className="header-profile-link" href="/profile">My profile</Link>
            <Link className="button button-dark header-cta" href="/dashboard">Your dashboard</Link>
          </> : <>
            <Link className="login-link" href="/login">Log in</Link>
            <Link className="button button-dark header-cta" href="/register">Join Egypt Tour <span aria-hidden="true">↗</span></Link>
          </>}
        </div>
        <MobileNavigation authenticated={Boolean(user)} />
      </div>
    </header>
  );
}

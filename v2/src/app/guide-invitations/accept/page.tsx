import Link from "next/link";
import { Header } from "@/components/header";
import { GuideInvitationAcceptForm } from "@/components/guide-invitation-accept-form";

export const instant = false;

export default async function AcceptGuideInvitationPage({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  const { token = "" } = await searchParams;
  return (
    <>
      <Header />
      <main className="page-shell">
        <p className="eyebrow">GUIDE ACCOUNT LINKING</p>
        <h1 className="page-title">Accept your guide invitation</h1>
        {token ? <GuideInvitationAcceptForm token={token} /> : <section className="form-card"><p className="form-error">This invitation link is missing its token.</p><Link href="/login">Go to sign in</Link></section>}
      </main>
    </>
  );
}

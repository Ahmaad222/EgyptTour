import Link from "next/link";
import { Header } from "@/components/header";
import { EmailChangeConfirmForm } from "@/components/email-change-confirm-form";

export const instant = false;

export default async function ConfirmEmailChangePage({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  const { token = "" } = await searchParams;
  return (
    <>
      <Header />
      <main className="page-shell">
        <p className="eyebrow">ACCOUNT SECURITY</p>
        <h1 className="page-title">Confirm your new email</h1>
        {token ? <EmailChangeConfirmForm token={token} /> : <section className="form-card"><p className="form-error">This confirmation link is missing its token.</p><Link href="/profile">Return to profile</Link></section>}
      </main>
    </>
  );
}

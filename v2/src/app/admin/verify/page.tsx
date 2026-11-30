import Link from "next/link";
import { Header } from "@/components/header";
import { AdminVerifyForm } from "@/components/admin-verify-form";

export const instant = false;

export default async function AdminVerifyPage({ searchParams }: { searchParams: Promise<{ email?: string }> }) {
  const { email } = await searchParams;
  return (
    <>
      <Header />
      <main className="page-shell">
        <p className="eyebrow">ADMINISTRATOR SECURITY</p>
        <h1 className="page-title">Two-step sign in</h1>
        <AdminVerifyForm initialEmail={email} />
        <p className="auth-foot"><Link href="/admin/login">Back to administrator sign in</Link></p>
      </main>
    </>
  );
}

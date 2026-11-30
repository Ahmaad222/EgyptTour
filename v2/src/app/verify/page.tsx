import { Header } from "@/components/header";
import { VerifyForm } from "@/components/verify-form";

export const instant = false;

export default async function VerifyPage({ searchParams }: { searchParams: Promise<{ email?: string }> }) {
  const { email } = await searchParams;
  return (
    <>
      <Header />
      <main className="page-shell">
        <p className="eyebrow">EMAIL VERIFICATION</p>
        <h1 className="page-title">Check your inbox</h1>
        <VerifyForm initialEmail={email} />
      </main>
    </>
  );
}

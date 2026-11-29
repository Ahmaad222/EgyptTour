import { Suspense } from "react";
import { Header } from "@/components/header";
import { PasswordResetForm } from "@/components/password-reset-form";

type ResetPageProps = {
  searchParams: Promise<{ token?: string }>;
};

async function ResetPasswordContent({ searchParams }: ResetPageProps) {
  const { token } = await searchParams;

  return (
    <main className="page-shell">
      <p className="eyebrow">ACCOUNT RECOVERY</p>
      <h1 className="page-title">Choose a new password</h1>
      <PasswordResetForm mode="reset" token={token} />
    </main>
  );
}

export default function ResetPage({ searchParams }: ResetPageProps) {
  return (
    <>
      <Header />
      <Suspense fallback={<main className="page-shell" aria-busy="true">Loading reset details…</main>}>
        <ResetPasswordContent searchParams={searchParams} />
      </Suspense>
    </>
  );
}

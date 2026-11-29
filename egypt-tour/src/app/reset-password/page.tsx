import { Suspense } from "react";
import { Header } from "@/components/header";
import { PasswordResetForm } from "@/components/password-reset-form";
import { getLocale } from "@/lib/locale";
import { t } from "@/lib/i18n";

type ResetPageProps = { searchParams: Promise<{ token?: string }> };

async function ResetPasswordContent({ searchParams }: ResetPageProps) {
  const [{ token }, locale] = await Promise.all([searchParams, getLocale()]);
  return <main className="page-shell"><p className="eyebrow">{t(locale, "auth.recoveryEyebrow")}</p><h1 className="page-title">{t(locale, "auth.choosePassword")}</h1><PasswordResetForm mode="reset" token={token} locale={locale}/></main>;
}

export const instant = false;

export default function ResetPage({ searchParams }: ResetPageProps) {
  return <><Header/><Suspense fallback={<main className="page-shell" aria-busy="true">Loading reset details…</main>}><ResetPasswordContent searchParams={searchParams}/></Suspense></>;
}

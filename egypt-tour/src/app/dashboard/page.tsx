import { redirect } from "next/navigation";
import { Header } from "@/components/header";
import { DashboardPanel } from "@/components/dashboard-panel";
import { getSession } from "@/lib/auth";
import { getLocale } from "@/lib/locale";
import { connection } from "next/server";

export const instant = false;

export default async function DashboardPage() {
  await connection();
  const [user, locale] = await Promise.all([getSession(), getLocale()]);
  if (!user) redirect("/login");
  return (
    <>
      <Header />
      <main className="page-shell page-shell--wide dashboard-page">
        <DashboardPanel user={user} locale={locale} />
      </main>
    </>
  );
}

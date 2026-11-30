import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Header } from "@/components/header";
import { DashboardPanel } from "@/components/dashboard-panel";
import { AgencyDashboardPanel } from "@/components/agency-dashboard-panel";
import { getSession } from "@/lib/auth";

export const instant = false;

export default async function DashboardPage() {
  await connection();
  const user = await getSession();
  if (!user) redirect("/login");

  if (user.accountType === "AGENCY" && user.platformRole !== "SUPER_ADMIN") {
    return (
      <>
        <Header />
        <main className="page-shell page-shell--wide dashboard-page">
          <AgencyDashboardPanel user={user} />
        </main>
      </>
    );
  }

  return <DashboardPanel user={user} />;
}

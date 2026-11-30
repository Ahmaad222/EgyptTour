import { redirect } from "next/navigation";
import { Header } from "@/components/header";
import { GuideInvitationForm } from "@/components/guide-invitation-form";
import { getSession } from "@/lib/auth";

export const instant = false;

export default async function AdminGuideInvitationPage() {
  const session = await getSession();
  if (!session || session.platformRole !== "SUPER_ADMIN") redirect("/admin/login");

  return (
    <>
      <Header />
      <main className="page-shell">
        <p className="eyebrow">PLATFORM ADMINISTRATION</p>
        <h1 className="page-title">Invite a tour guide</h1>
        <GuideInvitationForm />
      </main>
    </>
  );
}

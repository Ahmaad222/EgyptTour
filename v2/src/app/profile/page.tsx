import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Header } from "@/components/header";
import { ProfileSettings } from "@/components/profile-settings";
import { AccountSecuritySettings } from "@/components/account-security-settings";
import { getSession } from "@/lib/auth";

export const instant = false;

export default async function ProfilePage() {
  await connection();
  const user = await getSession();
  if (!user) redirect("/login");
  return (
    <>
      <Header />
      <main className="profile-page-shell">
        <ProfileSettings />
        <AccountSecuritySettings currentEmail={user.email} />
      </main>
    </>
  );
}

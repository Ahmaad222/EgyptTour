import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Header } from "@/components/header";
import { CommissionPanel } from "@/components/commission-panel";
import { getSession } from "@/lib/auth";

export const instant = false;

export default async function AdminCommissionsPage() {
  await connection();
  const session = await getSession();
  if (!session) redirect("/login");
  if (session.platformRole !== "SUPER_ADMIN") redirect("/dashboard");
  return <><Header/><main className="page-shell page-shell--wide admin-page"><CommissionPanel/></main></>;
}

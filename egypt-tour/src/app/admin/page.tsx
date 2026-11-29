import { redirect } from "next/navigation";
import { Header } from "@/components/header";
import { AdminCmsPanel } from "@/components/admin-cms-panel";
import { getSession } from "@/lib/auth";
import { connection } from "next/server";

export const instant = false;

export default async function AdminPage() {
  await connection();
  const session = await getSession();
  if (!session) redirect("/login");
  if (session.platformRole !== "SUPER_ADMIN") redirect("/dashboard");
  return <><Header/><main className="page-shell page-shell--wide admin-page"><AdminCmsPanel/></main></>;
}

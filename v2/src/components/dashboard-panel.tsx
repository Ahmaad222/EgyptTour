"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AdminDashboard, type AdminDashboardData } from "@/components/admin-dashboard";
import { GuideDashboard, type GuideDashboardData } from "@/components/guide-dashboard";
import { TouristDashboard, type TouristDashboardData } from "@/components/tourist-dashboard";

type User = { id: string; name: string; email: string; platformRole: string; accountType: string };
type Role = "ADMIN" | "GUIDE" | "TOURIST";
type WorkspaceData = AdminDashboardData | GuideDashboardData | TouristDashboardData;

async function fetchWorkspaceData(role: Role): Promise<WorkspaceData> {
  const requests = role === "ADMIN"
    ? [fetch("/api/admin", { cache: "no-store" })]
    : role === "GUIDE"
      ? [fetch("/api/guide/me", { cache: "no-store" })]
      : [fetch("/api/bookings?scope=personal", { cache: "no-store" }), fetch("/api/favorites", { cache: "no-store" })];
  const responses = await Promise.all(requests);
  const payloads = await Promise.all(responses.map((response) => response.json()));
  const failed = responses.findIndex((response, index) => !response.ok || payloads[index]?.error);
  if (failed >= 0) throw new Error(payloads[failed]?.error || "Unable to load this workspace.");
  if (role === "ADMIN") return payloads[0] as AdminDashboardData;
  if (role === "GUIDE") return payloads[0] as GuideDashboardData;
  return { bookings: payloads[0].bookings || [], favorites: payloads[1].favorites || [] } as TouristDashboardData;
}

export function DashboardPanel({ user }: { user: User }) {
  const role: Role = user.platformRole === "SUPER_ADMIN" ? "ADMIN" : user.accountType === "GUIDE" ? "GUIDE" : "TOURIST";
  const router = useRouter();
  const [adminData, setAdminData] = useState<AdminDashboardData | null>(null);
  const [touristData, setTouristData] = useState<TouristDashboardData | null>(null);
  const [guideData, setGuideData] = useState<GuideDashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busyId, setBusyId] = useState("");

  const applyData = useCallback((result: WorkspaceData) => {
    if (role === "ADMIN") setAdminData(result as AdminDashboardData);
    else if (role === "GUIDE") setGuideData(result as GuideDashboardData);
    else setTouristData(result as TouristDashboardData);
  }, [role]);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      applyData(await fetchWorkspaceData(role));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Unable to load this workspace.");
    } finally {
      setLoading(false);
    }
  }, [applyData, role]);

  useEffect(() => {
    let active = true;
    async function initialLoad() {
      try {
        const result = await fetchWorkspaceData(role);
        if (active) applyData(result);
      } catch (cause) {
        if (active) setError(cause instanceof Error ? cause.message : "Unable to load this workspace.");
      } finally {
        if (active) setLoading(false);
      }
    }
    void initialLoad();
    return () => { active = false; };
  }, [applyData, role]);

  async function adminAction(kind: "agencies" | "guides" | "users", id: string, status: string) {
    setBusyId(id);
    setError("");
    setNotice("");
    try {
      const response = await fetch(`/api/admin/${kind}/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "The change could not be saved.");
      setNotice(result.message || "Updated successfully.");
      await load();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "The change could not be saved.");
    } finally {
      setBusyId("");
    }
  }

  async function refreshWorkspace() {
    await load();
  }

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.replace("/login");
    router.refresh();
  }

  if (role === "TOURIST") {
    return <TouristDashboard user={{ name: user.name, email: user.email }} data={touristData} loading={loading} error={error} onRefresh={refreshWorkspace} onLogout={logout} />;
  }

  if (role === "GUIDE") {
    return <GuideDashboard user={{ name: user.name, email: user.email }} data={guideData} loading={loading} error={error} onRefresh={refreshWorkspace} onLogout={logout} />;
  }

  return <AdminDashboard user={{ name: user.name, email: user.email }} data={adminData} loading={loading} error={error} notice={notice} busyId={busyId} onRefresh={refreshWorkspace} onLogout={logout} onAction={adminAction} />;
}

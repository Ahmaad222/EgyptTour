"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
export function DriverInviteAccept({ token }: { token: string }) {
  const [busy,setBusy]=useState(false), [error,setError]=useState("");
  const router=useRouter();
  async function accept() {
    setBusy(true); setError("");
    try {
      const response=await fetch("/api/driver-invitations/accept",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({token})});
      const result=await response.json();
      if(!response.ok)throw new Error(result.error||"Could not accept this invitation.");
      router.push("/dashboard");router.refresh();
    } catch(e) { setError(e instanceof Error?e.message:"The invitation could not be accepted."); }
    finally { setBusy(false); }
  }
  return <div className="form-card"><p>You are about to link a driver profile to your Egypt Tour account. The profile and assigned work will appear in your provider workspace.</p>{error&&<p className="form-error" role="alert">{error}</p>}<button className="button button-dark full-button" type="button" onClick={accept} disabled={busy}>{busy?"Accepting invitation…":"Accept driver invitation"} <span aria-hidden="true">↗</span></button></div>;
}

import Link from "next/link";
import { Header } from "@/components/header";
import { DriverInviteAccept } from "@/components/driver-invite-accept";
import { getSession } from "@/lib/auth";
export default async function DriverInvitePage({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  const [{token},session]=await Promise.all([searchParams,getSession()]);
  return <><Header/><main className="page-shell auth-page"><p className="eyebrow">DRIVER ACCOUNT INVITATION</p><h1 className="page-title">Connect with your driver profile.</h1>
    {!token?<div className="empty-state"><p>This invitation link is incomplete. Ask the provider to send a new invitation.</p></div>
    :!session?<div className="form-card"><p>Sign in with the email address that received this invitation. Create and verify an Egypt Tour account first if needed.</p><Link className="button button-dark" href="/login">Log in to accept</Link><p className="auth-foot">New to Egypt Tour? <Link href="/register">Create a traveller account</Link>.</p></div>
    :!session.emailVerifiedAt?<div className="form-card"><p>Verify your email address before accepting this driver invitation.</p><Link className="button button-dark" href={`/verify?email=${encodeURIComponent(session.email)}`}>Verify email</Link></div>
    :<DriverInviteAccept token={token}/>}</main></>;
}

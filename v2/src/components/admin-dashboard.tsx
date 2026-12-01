"use client";

import Link from "next/link";
import { formatCairoDate } from "@/lib/dates";

export type AdminDashboardData = {
  agencies: {
    id: string; name: string; status: string; city: string; email: string; createdAt: string;
    _count: { guides: number; tours: number; bookings: number };
  }[];
  guides: {
    id: string; name: string; bio: string; status: string; cities: string[]; languages: string[];
    pricePerDay: string; yearsExperience: number; agency: { name: string; status: string } | null;
    user?: { name: string; email: string } | null;
    documents: { id: string; type: string; fileName: string }[];
  }[];
  bookings: {
    id: string; status: string; startDate: string; endDate: string; estimatedPrice: string; finalPrice: string | null;
    guide: { id?: string; name: string }; agency: { name: string };
    tourist?: { name: string; email?: string }; tour?: { name: string } | null;
  }[];
  users: { id: string; name: string; email: string; platformRole: string; accountType: string; isActive: boolean; createdAt: string }[];
  logs: { id: string; action: string; entityType: string; entityId: string; reason: string | null; createdAt: string; actor?: { name: string } }[];
};

type ActionKind = "agencies" | "guides" | "users";
type Props = {
  user: { name: string; email: string };
  data: AdminDashboardData | null;
  loading: boolean;
  error: string;
  notice: string;
  busyId: string;
  onRefresh: () => Promise<void>;
  onLogout: () => Promise<void>;
  onAction: (kind: ActionKind, id: string, status: string) => Promise<void>;
};

function initials(name: string) {
  return name.split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]?.toUpperCase()).join("") || "ET";
}

function money(value: string | number | null | undefined) {
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(Number(value || 0));
}

function label(value: string) {
  return value.replaceAll("_", " ").toLowerCase().replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function AdminStatus({ value }: { value: string }) {
  return <span className={`admin-status admin-status--${value.toLowerCase().replaceAll("_", "-")}`}>{label(value)}</span>;
}

function AdminEmpty({ title, body }: { title: string; body: string }) {
  return <div className="admin-empty"><span aria-hidden="true">✧</span><strong>{title}</strong><p>{body}</p></div>;
}

export function AdminDashboard({ user, data, loading, error, notice, busyId, onRefresh, onLogout, onAction }: Props) {
  const agencies = data?.agencies ?? [];
  const guides = data?.guides ?? [];
  const bookings = data?.bookings ?? [];
  const users = data?.users ?? [];
  const logs = data?.logs ?? [];
  const pendingAgencies = agencies.filter((item) => item.status === "PENDING");
  const pendingGuides = guides.filter((item) => item.status === "PENDING");
  const activeBookings = bookings.filter((item) => ["CONFIRMED", "PENDING_AGENCY"].includes(item.status));
  const completedBookings = bookings.filter((item) => ["CONFIRMED", "COMPLETED"].includes(item.status));
  const bookingValue = completedBookings.reduce((sum, item) => sum + Number(item.finalPrice || item.estimatedPrice || 0), 0);
  const activeUsers = users.filter((item) => item.isActive).length;
  const approvedAgencies = agencies.filter((item) => item.status === "APPROVED").length;
  const approvedGuides = guides.filter((item) => item.status === "APPROVED").length;
  const pipeline = ["PENDING_AGENCY", "CONFIRMED", "COMPLETED", "REJECTED", "CANCELLED", "EXPIRED"].map((status) => ({ status, count: bookings.filter((item) => item.status === status).length }));
  const maxPipeline = Math.max(1, ...pipeline.map((item) => item.count));
  const firstName = user.name.trim().split(/\s+/)[0] || "Administrator";
  const pendingReviewCount = pendingAgencies.length + pendingGuides.length;

  return (
    <div className="admin-dashboard">
      <aside className="admin-sidebar" aria-label="Platform administration">
        <Link href="/" className="admin-brand" aria-label="Egypt Tour home">egypt<span>tour</span><i>.</i></Link>
        <div className="admin-sidebar__caption">PLATFORM CONTROL</div>
        <nav className="admin-nav" aria-label="Admin navigation">
          <a href="#admin-overview" className="admin-nav__link is-active"><span aria-hidden="true">⌂</span>Overview</a>
          <a href="#review-queue" className="admin-nav__link"><span aria-hidden="true">▤</span>Applications{pendingReviewCount > 0 && <b>{pendingReviewCount}</b>}</a>
          <a href="#admin-bookings" className="admin-nav__link"><span aria-hidden="true">▣</span>Bookings</a>
          <a href="#admin-partners" className="admin-nav__link"><span aria-hidden="true">◇</span>Partner network</a>
          <a href="#admin-users" className="admin-nav__link"><span aria-hidden="true">♙</span>Users</a>
          <a href="#admin-activity" className="admin-nav__link"><span aria-hidden="true">◷</span>Audit trail</a>
          <div className="admin-nav__divider" />
          <Link href="/admin/catalog" className="admin-nav__link">Catalog</Link>
          <Link href="/admin/guides/invite" className="admin-nav__link"><span aria-hidden="true">✉</span>Invite a guide</Link>
        </nav>
        <div className="admin-sidebar__bottom">
          <div className="admin-sidebar-note"><span aria-hidden="true">✦</span><strong>One platform.<br />Every journey.</strong><p>Keep the traveller, guide and partner experience running smoothly.</p><Link href="/admin/guides/invite">Invite a guide ↗</Link></div>
          <Link href="/profile" className="admin-account"><span className="admin-avatar">{initials(user.name)}</span><span><strong>{user.name}</strong><small>Super administrator</small></span><b aria-hidden="true">↗</b></Link>
          <button className="admin-signout" onClick={() => void onLogout()}><span aria-hidden="true">↪</span> Sign out</button>
        </div>
      </aside>

      <main className="admin-main" id="admin-overview">
        <header className="admin-topbar"><div className="admin-breadcrumb"><span>EgyptTour</span><b>/</b><strong>Control centre</strong></div><div className="admin-topbar__actions"><button className="admin-refresh" onClick={() => void onRefresh()} disabled={loading}><span aria-hidden="true">↻</span> Refresh</button><Link href="/admin/guides/invite" className="admin-invite-button">Invite a guide <span aria-hidden="true">↗</span></Link><Link href="/profile" className="admin-topbar-profile"><span className="admin-avatar admin-avatar--small">{initials(user.name)}</span><span>Account</span></Link><button className="admin-mobile-signout" onClick={() => void onLogout()} aria-label="Sign out" title="Sign out">↪</button></div></header>

        <div className="admin-content">
          <div className="admin-greeting-row"><div><p className="admin-eyebrow">SUPER ADMINISTRATION</p><h1>Good evening, {firstName}<span>.</span></h1><p>Your platform at a glance. Review activity, partners and bookings across EgyptTour.</p></div><span className="admin-secure-label"><i /> SECURE ADMIN SESSION</span></div>

          {error && <div className="admin-alert admin-alert--error" role="alert"><span>{error}</span><button onClick={() => void onRefresh()}>Try again</button></div>}
          {notice && <div className="admin-alert admin-alert--success" role="status">{notice}</div>}

          <section className="admin-hero-card">
            <div><p className="admin-eyebrow">PLATFORM HEALTH</p><h2>Every detail shapes<br /><em>the guest experience.</em></h2><p>Keep your partner network healthy, applications moving and bookings visible from one place.</p><div className="admin-hero-actions"><a href="#review-queue" className="admin-hero-primary">Review applications <span aria-hidden="true">↗</span></a><a href="#admin-bookings" className="admin-hero-secondary">View bookings →</a></div></div>
            <div className="admin-hero-summary"><span>REQUIRES ATTENTION</span><strong>{loading ? "—" : pendingReviewCount}</strong><small>pending partner applications</small><i><b style={{ width: `${pendingReviewCount ? 100 : 0}%` }} /></i><Link href="#review-queue">Open review queue ↗</Link></div>
            <div className="admin-hero-decoration" aria-hidden="true"><span /><i /><b /></div>
          </section>

          <section className="admin-stat-grid" aria-label="Platform metrics">
            <article className="admin-stat-card"><span className="admin-stat-icon admin-stat-icon--blue" aria-hidden="true">♙</span><div><small>Registered users</small><strong>{loading ? "—" : users.length}</strong><span>{activeUsers} active accounts</span></div></article>
            <article className="admin-stat-card"><span className="admin-stat-icon admin-stat-icon--gold" aria-hidden="true">◇</span><div><small>Partner agencies</small><strong>{loading ? "—" : agencies.length}</strong><span>{approvedAgencies} approved partners</span></div></article>
            <article className="admin-stat-card"><span className="admin-stat-icon admin-stat-icon--sage" aria-hidden="true">⌖</span><div><small>Guide profiles</small><strong>{loading ? "—" : guides.length}</strong><span>{approvedGuides} approved guides</span></div></article>
            <article className="admin-stat-card"><span className="admin-stat-icon admin-stat-icon--rose" aria-hidden="true">▣</span><div><small>Active bookings</small><strong>{loading ? "—" : activeBookings.length}</strong><span>Pending and confirmed</span></div></article>
            <article className="admin-stat-card"><span className="admin-stat-icon admin-stat-icon--violet" aria-hidden="true">$</span><div><small>Booking value</small><strong>{loading ? "—" : money(bookingValue)}</strong><span>Confirmed and completed</span></div></article>
          </section>

          <section className="admin-insight-grid">
            <article className="admin-panel admin-pipeline-panel">
              <div className="admin-section-heading"><div><p className="admin-eyebrow">BOOKING PIPELINE</p><h2>Booking status</h2></div><span className="admin-count-label">{bookings.length} total records</span></div>
              {loading ? <div className="admin-skeleton-list"><i /><i /><i /><i /></div> : bookings.length ? <div className="admin-pipeline-list">{pipeline.map((item) => <div className="admin-pipeline-row" key={item.status}><span>{label(item.status)}</span><div><i style={{ width: `${(item.count / maxPipeline) * 100}%` }} /></div><strong>{item.count}</strong></div>)}</div> : <AdminEmpty title="No booking activity yet" body="Booking stages will appear here as travellers start requesting journeys." />}
            </article>
            <article className="admin-panel admin-attention-panel">
              <div className="admin-section-heading"><div><p className="admin-eyebrow">NEEDS YOUR ATTENTION</p><h2>Review queue</h2></div><span className="admin-attention-count">{loading ? "—" : pendingReviewCount}</span></div>
              <div className="admin-attention-metrics"><div><span>Agency applications</span><strong>{loading ? "—" : pendingAgencies.length}</strong></div><div><span>Guide applications</span><strong>{loading ? "—" : pendingGuides.length}</strong></div></div>
              <a href="#review-queue" className="admin-panel-link">Open application reviews <span aria-hidden="true">↗</span></a>
            </article>
          </section>

          <section className="admin-panel admin-review-panel" id="review-queue">
            <div className="admin-section-heading"><div><p className="admin-eyebrow">PARTNER ONBOARDING</p><h2>Applications to review</h2></div><span className="admin-count-label">{pendingReviewCount} pending</span></div>
            {loading ? <div className="admin-skeleton-list"><i /><i /><i /></div> : pendingReviewCount ? <div className="admin-application-grid">
              {pendingAgencies.map((agency) => <article className="admin-application-card" key={agency.id}><div className="admin-application-mark">AG</div><div className="admin-application-copy"><strong>{agency.name}</strong><span>{agency.city} · Agency</span><small>{agency._count.guides} guides · {agency._count.tours} journeys · {agency._count.bookings} bookings</small></div><AdminStatus value={agency.status} /><div className="admin-application-actions"><button disabled={busyId === agency.id} onClick={() => void onAction("agencies", agency.id, "APPROVED")}>Approve</button><button className="is-danger" disabled={busyId === agency.id} onClick={() => void onAction("agencies", agency.id, "REJECTED")}>Reject</button></div></article>)}
              {pendingGuides.map((guide) => {
                const missingRequirements = Boolean(guide.user && (guide.bio.trim().length < 40 || !guide.documents.some((document) => document.type === "CV")));
                return <article className="admin-application-card" key={guide.id}><div className="admin-application-mark admin-application-mark--guide">TG</div><div className="admin-application-copy"><strong>{guide.name}</strong><span>{guide.user?.email || guide.agency?.name || "Independent guide"}</span><small>{guide.yearsExperience} years · {guide.cities.slice(0, 2).join(", ") || "Locations not set"}</small>{missingRequirements && <em>Profile needs a 40+ character bio and CV before approval.</em>}</div><AdminStatus value={guide.status} /><div className="admin-application-actions"><button disabled={busyId === guide.id || missingRequirements} onClick={() => void onAction("guides", guide.id, "APPROVED")}>Approve</button><button className="is-danger" disabled={busyId === guide.id} onClick={() => void onAction("guides", guide.id, "REJECTED")}>Reject</button></div></article>;
              })}
            </div> : <AdminEmpty title="You're all caught up" body="There are no pending agency or guide applications to review right now." />}
          </section>

          <section className="admin-panel" id="admin-bookings">
            <div className="admin-section-heading"><div><p className="admin-eyebrow">TRAVELLER ACTIVITY</p><h2>Recent bookings</h2></div><span className="admin-count-label">{bookings.length} total</span></div>
            {loading ? <div className="admin-skeleton-list"><i /><i /><i /></div> : bookings.length ? <div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>TRAVELLER</th><th>GUIDE / EXPERIENCE</th><th>AGENCY</th><th>DATES</th><th>STATUS</th><th className="is-right">VALUE</th></tr></thead><tbody>{bookings.slice(0, 8).map((booking) => <tr key={booking.id}><td><strong>{booking.tourist?.name || "Traveller"}</strong><small>{booking.tourist?.email || "—"}</small></td><td><strong>{booking.tour?.name || booking.guide.name}</strong><small>{booking.guide.name}</small></td><td>{booking.agency.name}</td><td>{formatCairoDate(booking.startDate)}<small>to {formatCairoDate(booking.endDate)}</small></td><td><AdminStatus value={booking.status} /></td><td className="is-right"><strong>{money(booking.finalPrice || booking.estimatedPrice)}</strong></td></tr>)}</tbody></table></div> : <AdminEmpty title="No bookings to display" body="New traveller requests will appear in this table." />}
          </section>

          <section className="admin-network-grid" id="admin-partners">
            <article className="admin-panel"><div className="admin-section-heading"><div><p className="admin-eyebrow">PARTNER NETWORK</p><h2>Agencies</h2></div><span className="admin-count-label">{agencies.length} partners</span></div>{loading ? <div className="admin-skeleton-list"><i /><i /><i /></div> : agencies.length ? <div className="admin-entity-list">{agencies.slice(0, 6).map((agency) => <div className="admin-entity-row" key={agency.id}><span className="admin-entity-avatar">AG</span><span className="admin-entity-copy"><strong>{agency.name}</strong><small>{agency.city} · {agency._count.guides} guides · {agency._count.tours} tours</small></span><AdminStatus value={agency.status} /></div>)}</div> : <AdminEmpty title="No agencies yet" body="Registered partners will appear here." />}</article>
            <article className="admin-panel"><div className="admin-section-heading"><div><p className="admin-eyebrow">LOCAL EXPERTS</p><h2>Guide profiles</h2></div><span className="admin-count-label">{guides.length} guides</span></div>{loading ? <div className="admin-skeleton-list"><i /><i /><i /></div> : guides.length ? <div className="admin-entity-list">{guides.slice(0, 6).map((guide) => <div className="admin-entity-row" key={guide.id}><span className="admin-entity-avatar admin-entity-avatar--guide">TG</span><span className="admin-entity-copy"><strong>{guide.name}</strong><small>{guide.agency?.name || "Independent guide"} · {guide.cities.slice(0, 2).join(", ") || "No locations"}</small></span><AdminStatus value={guide.status} /></div>)}</div> : <AdminEmpty title="No guide profiles yet" body="Guide profiles will appear here after registration or invitation." />}</article>
          </section>

          <section className="admin-panel" id="admin-users">
            <div className="admin-section-heading"><div><p className="admin-eyebrow">ACCOUNT GOVERNANCE</p><h2>User access</h2></div><span className="admin-count-label">{users.length} accounts · {activeUsers} active</span></div>
            {loading ? <div className="admin-skeleton-list"><i /><i /><i /></div> : users.length ? <div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>USER</th><th>EMAIL</th><th>ACCOUNT TYPE</th><th>ACCESS</th><th className="is-right">ACTION</th></tr></thead><tbody>{users.slice(0, 10).map((item) => <tr key={item.id}><td><strong>{item.name}</strong><small>{item.platformRole === "SUPER_ADMIN" ? "Platform owner" : "Registered member"}</small></td><td>{item.email}</td><td>{item.platformRole === "SUPER_ADMIN" ? "Super Admin" : label(item.accountType)}</td><td><AdminStatus value={item.isActive ? "ACTIVE" : "SUSPENDED"} /></td><td className="is-right">{item.platformRole === "SUPER_ADMIN" ? <span className="admin-protected-label">Protected</span> : <button className="admin-user-action" disabled={busyId === item.id} onClick={() => void onAction("users", item.id, item.isActive ? "SUSPENDED" : "ACTIVE")}>{item.isActive ? "Suspend" : "Restore"}</button>}</td></tr>)}</tbody></table></div> : <AdminEmpty title="No registered users yet" body="New accounts will appear here." />}
          </section>

          <section className="admin-panel" id="admin-activity">
            <div className="admin-section-heading"><div><p className="admin-eyebrow">AUDIT TRAIL</p><h2>Recent platform activity</h2></div><span className="admin-count-label">{logs.length} events</span></div>
            {loading ? <div className="admin-skeleton-list"><i /><i /><i /></div> : logs.length ? <div className="admin-activity-list">{logs.slice(0, 8).map((log) => <div className="admin-activity-row" key={log.id}><span className="admin-activity-dot" /><div><strong>{label(log.action)}</strong><small>{label(log.entityType)} · {log.actor?.name || "Platform user"}</small></div><time>{new Date(log.createdAt).toLocaleString("en", { dateStyle: "medium", timeStyle: "short" })}</time></div>)}</div> : <AdminEmpty title="No activity recorded" body="Administrative actions will be listed here." />}
          </section>

          <footer className="admin-footer"><span>EGYPTTOUR · PLATFORM ADMINISTRATION</span><div><Link href="/admin/guides/invite">Invite a guide</Link><Link href="/">View website</Link><Link href="/profile">Account settings</Link></div></footer>
        </div>
      </main>
    </div>
  );
}

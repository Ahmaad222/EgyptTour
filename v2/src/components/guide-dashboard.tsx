"use client";

import Image from "next/image";
import Link from "next/link";
import { cairoDateString, dateOnly, formatCairoDate } from "@/lib/dates";

export type GuideDashboardData = {
  guide: {
    id: string;
    name: string;
    bio: string;
    yearsExperience: number;
    languages: string[];
    cities: string[];
    pricePerDay: string;
    status: string;
    documents: { id: string; type: string; fileName: string; createdAt: string }[];
    workingDays: { weekday: number }[];
    blockedDates: { date: string; reason: string | null }[];
    bookings: {
      id: string;
      status: string;
      startDate: string;
      endDate: string;
      estimatedPrice: string;
      finalPrice: string | null;
      guide: { id?: string; name: string };
      agency: { name: string };
      tourist?: { name: string; email?: string };
      tour?: { name: string } | null;
    }[];
  };
};

type Props = {
  user: { name: string; email: string };
  data: GuideDashboardData | null;
  loading: boolean;
  error: string;
  onRefresh: () => Promise<void>;
  onLogout: () => Promise<void>;
};

const weekdays = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const shortWeekdays = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

function initials(name: string) {
  return name.split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]?.toUpperCase()).join("") || "ET";
}

function money(value: string | number | null | undefined) {
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(Number(value || 0));
}

function statusLabel(value: string) {
  return value.replaceAll("_", " ").toLowerCase().replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function GuideStatus({ value }: { value: string }) {
  return <span className={`guide-status guide-status--${value.toLowerCase()}`}>{statusLabel(value)}</span>;
}

function BookingStatus({ value }: { value: string }) {
  return <span className={`guide-booking-status guide-booking-status--${value.toLowerCase().replaceAll("_", "-")}`}>{statusLabel(value)}</span>;
}

function GuideEmptyState({ title, body, href, action }: { title: string; body: string; href: string; action: string }) {
  return <div className="guide-empty-state"><span aria-hidden="true">✦</span><strong>{title}</strong><p>{body}</p><Link href={href}>{action} <span aria-hidden="true">↗</span></Link></div>;
}

export function GuideDashboard({ user, data, loading, error, onRefresh, onLogout }: Props) {
  const guide = data?.guide;
  const today = cairoDateString();
  const bookings = guide?.bookings ?? [];
  const activeBookings = bookings
    .filter((booking) => dateOnly(booking.endDate) >= today && ["PENDING_AGENCY", "CONFIRMED"].includes(booking.status))
    .sort((a, b) => dateOnly(a.startDate).localeCompare(dateOnly(b.startDate)));
  const pendingBookings = bookings.filter((booking) => booking.status === "PENDING_AGENCY").length;
  const workingDaySet = new Set(guide?.workingDays.map((day) => day.weekday) ?? []);
  const hasCv = guide?.documents.some((document) => document.type === "CV") ?? false;
  const completionItems = guide ? [
    { label: "Professional name", done: guide.name.trim().length > 2 },
    { label: "Biography (40+ characters)", done: guide.bio.trim().length >= 40 },
    { label: "Guiding experience", done: guide.yearsExperience > 0 },
    { label: "Languages", done: guide.languages.length > 0 },
    { label: "Work locations", done: guide.cities.length > 0 },
    { label: "CV document", done: hasCv },
  ] : [];
  const completion = completionItems.length ? Math.round((completionItems.filter((item) => item.done).length / completionItems.length) * 100) : 0;
  const firstName = user.name.trim().split(/\s+/)[0] || "there";
  const statusCopy: Record<string, { title: string; body: string }> = {
    PENDING: { title: "Your profile is under review", body: "The EgyptTour team is reviewing your professional details. You can keep your profile up to date while you wait." },
    APPROVED: { title: "Your profile is live in the guide directory", body: "Travellers can discover your services and request bookings through EgyptTour." },
    REJECTED: { title: "Your profile needs attention", body: "Your profile is not currently listed. Review your details and contact the platform team if you need help." },
    SUSPENDED: { title: "Your public listing is paused", body: "Your guide profile is temporarily not visible to travellers. Please contact the platform team for next steps." },
  };
  const profileStatus = guide?.status ?? "PENDING";
  const statusMessage = statusCopy[profileStatus] ?? statusCopy.PENDING;

  return (
    <div className="guide-dashboard">
      <aside className="guide-sidebar" aria-label="Guide workspace">
        <Link href="/" className="guide-brand" aria-label="Egypt Tour home">egypt<span>tour</span><i>.</i></Link>
        <div className="guide-sidebar__caption">GUIDE STUDIO</div>
        <nav className="guide-nav" aria-label="Guide navigation">
          <a href="#guide-overview" className="guide-nav__link is-active"><span aria-hidden="true">⌂</span>Overview</a>
          <a href="#guest-bookings" className="guide-nav__link"><span aria-hidden="true">▣</span>Guest bookings</a>
          <a href="#weekly-availability" className="guide-nav__link"><span aria-hidden="true">▦</span>Weekly availability</a>
          <a href="#blocked-dates" className="guide-nav__link"><span aria-hidden="true">◷</span>Blocked dates</a>
          <div className="guide-nav__divider" />
          <Link href="/profile" className="guide-nav__link"><span aria-hidden="true">⚙</span>Profile settings</Link>
          {guide?.status === "APPROVED" && <Link href={`/guides/${guide.id}`} className="guide-nav__link"><span aria-hidden="true">↗</span>Public profile</Link>}
          <Link href="/guides" className="guide-nav__link"><span aria-hidden="true">⌖</span>Guide directory</Link>
        </nav>
        <div className="guide-sidebar__bottom">
          <div className="guide-sidebar-tip"><span aria-hidden="true">✧</span><strong>Your reputation starts with the details.</strong><p>Keep your biography, languages and availability accurate so guests know what to expect.</p><Link href="/profile">Review your profile ↗</Link></div>
          <Link href="/profile" className="guide-account"><span className="guide-avatar">{initials(user.name)}</span><span><strong>{user.name}</strong><small>{user.email}</small></span><b aria-hidden="true">↗</b></Link>
          <button className="guide-signout" onClick={() => void onLogout()}><span aria-hidden="true">↪</span> Sign out</button>
        </div>
      </aside>

      <main className="guide-main" id="guide-overview">
        <header className="guide-topbar"><div className="guide-breadcrumb"><span>EgyptTour</span><b>/</b><strong>Guide studio</strong></div><div className="guide-topbar__actions"><button className="guide-refresh" onClick={() => void onRefresh()} disabled={loading}><span aria-hidden="true">↻</span> Refresh</button><Link href="/profile" className="guide-topbar-profile"><span className="guide-avatar guide-avatar--small">{initials(user.name)}</span><span>My profile</span></Link><button className="guide-mobile-signout" onClick={() => void onLogout()} aria-label="Sign out" title="Sign out">↪</button></div></header>

        <div className="guide-content">
          <div className="guide-greeting-row"><div><p className="guide-eyebrow">YOUR PROFESSIONAL SPACE</p><h1>Good to see you, {firstName}<span>.</span></h1><p>Manage your guiding work, guest requests and availability.</p></div><Link href="/profile" className="guide-outline-button">Manage profile <span aria-hidden="true">↗</span></Link></div>

          {error && <div className="guide-alert" role="alert"><span>{error}</span><button onClick={() => void onRefresh()}>Try again</button></div>}

          {loading ? <div className="guide-loading"><span /><span /><span /><span /></div> : guide ? <>
            <section className={`guide-status-banner guide-status-banner--${profileStatus.toLowerCase()}`} aria-live="polite">
              <span className="guide-status-banner__icon" aria-hidden="true">{profileStatus === "APPROVED" ? "✓" : profileStatus === "SUSPENDED" ? "!" : "◷"}</span>
              <div><strong>{statusMessage.title}</strong><p>{statusMessage.body}</p></div>
              <GuideStatus value={profileStatus} />
            </section>

            <section className="guide-profile-hero">
              <div className="guide-profile-hero__image"><Image src="/images/egypt/luxor.webp" alt="Ancient Luxor temple columns" fill sizes="(max-width: 900px) 100vw, 360px" /></div>
              <div className="guide-profile-hero__copy"><p className="guide-eyebrow">YOUR GUIDE IDENTITY</p><h2>{guide.name}</h2><p>{guide.bio.trim() ? guide.bio : "Add a short introduction so travellers can learn about your expertise, personality and the stories you love to share."}</p><div className="guide-profile-hero__meta"><span>⌖ {guide.cities.length ? guide.cities.slice(0, 3).join(" · ") : "Add your work locations"}</span><span>✧ {guide.yearsExperience} years experience</span></div><div className="guide-profile-hero__actions"><Link href="/profile" className="guide-primary-button">Update your profile <span aria-hidden="true">↗</span></Link>{profileStatus === "APPROVED" && <Link href={`/guides/${guide.id}`} className="guide-secondary-link">View public listing →</Link>}</div></div>
              <div className="guide-profile-hero__score"><span>PROFILE</span><strong>{completion}<small>%</small></strong><i><b style={{ width: `${completion}%` }} /></i><small>complete</small></div>
            </section>

            <section className="guide-stat-grid" aria-label="Guide business summary">
              <article className="guide-stat-card"><span className="guide-stat-icon guide-stat-icon--sand" aria-hidden="true">▣</span><div><small>Upcoming bookings</small><strong>{activeBookings.length}</strong><span>Current and future guest visits</span></div></article>
              <article className="guide-stat-card"><span className="guide-stat-icon guide-stat-icon--amber" aria-hidden="true">◷</span><div><small>Pending requests</small><strong>{pendingBookings}</strong><span>Waiting for partner confirmation</span></div></article>
              <article className="guide-stat-card"><span className="guide-stat-icon guide-stat-icon--sage" aria-hidden="true">⌖</span><div><small>Work locations</small><strong>{guide.cities.length}</strong><span>Cities in your service area</span></div></article>
              <article className="guide-stat-card"><span className="guide-stat-icon guide-stat-icon--blue" aria-hidden="true">◎</span><div><small>Day rate</small><strong>{money(guide.pricePerDay)}</strong><span>Your indicative daily rate</span></div></article>
            </section>

            <section className="guide-work-grid">
              <article className="guide-panel guide-bookings-panel" id="guest-bookings">
                <div className="guide-section-heading"><div><p className="guide-eyebrow">GUEST MANAGEMENT</p><h2>Upcoming bookings</h2></div><span className="guide-record-count">{activeBookings.length} upcoming</span></div>
                {activeBookings.length ? <div className="guide-booking-list">{activeBookings.slice(0, 7).map((booking) => <div className="guide-booking-row" key={booking.id}><span className="guide-booking-date"><strong>{new Date(booking.startDate).getUTCDate()}</strong><small>{new Date(booking.startDate).toLocaleString("en", { month: "short", timeZone: "UTC" })}</small></span><span className="guide-booking-copy"><strong>{booking.tour?.name || "Private guide experience"}</strong><small>{booking.tourist?.name || "Guest"} · {formatCairoDate(booking.startDate)} – {formatCairoDate(booking.endDate)}</small></span><span className="guide-booking-value"><strong>{money(booking.finalPrice || booking.estimatedPrice)}</strong><BookingStatus value={booking.status} /></span></div>)}</div> : <GuideEmptyState title="Your next guest is still out there" body="Once travellers request your services, their booking details and trip dates will appear here." href="/guides" action="View the guide directory" />}
                {activeBookings.length > 7 && <p className="guide-panel-footnote">Showing the next 7 scheduled guest bookings. Refresh to check for updates.</p>}
              </article>

              <article className="guide-panel guide-readiness-panel">
                <div className="guide-section-heading"><div><p className="guide-eyebrow">BUILD TRUST</p><h2>Profile readiness</h2></div><strong className="guide-readiness-score">{completion}%</strong></div>
                <div className="guide-progress-track"><span style={{ width: `${completion}%` }} /></div>
                <p className="guide-readiness-copy">Complete these essentials to help travellers understand your expertise and feel confident booking with you.</p>
                <ul className="guide-checklist">{completionItems.map((item) => <li className={item.done ? "is-done" : ""} key={item.label}><span aria-hidden="true">{item.done ? "✓" : "○"}</span>{item.label}</li>)}</ul>
                <Link href="/profile" className="guide-primary-button guide-primary-button--full">Improve your profile <span aria-hidden="true">↗</span></Link>
              </article>
            </section>

            <section className="guide-availability-grid">
              <article className="guide-panel" id="weekly-availability">
                <div className="guide-section-heading"><div><p className="guide-eyebrow">WEEKLY SCHEDULE</p><h2>Your working days</h2></div><Link href="/profile" className="guide-panel-link">Edit settings ↗</Link></div>
                <div className="guide-week-grid">{weekdays.map((day, index) => <div className={`guide-week-day ${workingDaySet.has(index) ? "is-working" : ""}`} key={day}><span>{shortWeekdays[index]}</span><strong>{workingDaySet.has(index) ? "Available" : "Off"}</strong><i /></div>)}</div>
                <p className="guide-panel-footnote">These are your saved weekly working days. Date-specific availability is shown separately below.</p>
              </article>
              <article className="guide-panel" id="blocked-dates">
                <div className="guide-section-heading"><div><p className="guide-eyebrow">DATE EXCEPTIONS</p><h2>Blocked dates</h2></div><span className="guide-record-count">{guide.blockedDates.length} dates</span></div>
                {guide.blockedDates.length ? <div className="guide-blocked-list">{guide.blockedDates.slice(0, 5).map((blocked) => <div className="guide-blocked-row" key={blocked.date}><span aria-hidden="true">◷</span><div><strong>{formatCairoDate(blocked.date)}</strong><small>{blocked.reason || "Unavailable"}</small></div></div>)}</div> : <div className="guide-no-blocks"><span aria-hidden="true">✓</span><p>No blocked dates saved. Your calendar has no date-specific exceptions.</p></div>}
              </article>
            </section>

            <section className="guide-panel guide-offer-panel">
              <div className="guide-section-heading"><div><p className="guide-eyebrow">WHAT YOU OFFER</p><h2>Your professional details</h2></div><Link href="/profile" className="guide-panel-link">Edit details ↗</Link></div>
              <div className="guide-offer-grid"><div><span>Languages</span><strong>{guide.languages.length ? guide.languages.join(", ") : "Not added yet"}</strong></div><div><span>Service locations</span><strong>{guide.cities.length ? guide.cities.join(", ") : "Not added yet"}</strong></div><div><span>Experience</span><strong>{guide.yearsExperience} {guide.yearsExperience === 1 ? "year" : "years"}</strong></div><div><span>CV documents</span><strong>{guide.documents.filter((document) => document.type === "CV").length} uploaded</strong></div></div>
            </section>
          </> : <GuideEmptyState title="Your guide profile is not connected yet" body="Your account is ready, but there is no guide profile linked to it. Contact the platform team to finish setup." href="/profile" action="Open account settings" />}

          <footer className="guide-footer"><span>EGYPTTOUR · YOUR GUIDE STUDIO</span><div><Link href="/guides">Public directory</Link><Link href="/profile">Account settings</Link><Link href="/">View website</Link></div></footer>
        </div>
      </main>
    </div>
  );
}

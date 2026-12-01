"use client";

import Image from "next/image";
import Link from "next/link";
import { cairoDateString, dateOnly, formatCairoDate } from "@/lib/dates";

export type TouristDashboardData = {
  bookings: {
    id: string;
    status: string;
    startDate: string;
    endDate: string;
    estimatedPrice: string;
    finalPrice: string | null;
    guide: { id?: string; name: string };
    agency: { name: string };
    tour?: { id?: string; name: string } | null;
  }[];
  favorites: {
    id: string;
    guide: { id: string; name: string; agency: { name: string } | null };
  }[];
};

type Props = {
  user: { name: string; email: string };
  data: TouristDashboardData | null;
  loading: boolean;
  error: string;
  onRefresh: () => Promise<void>;
  onLogout: () => Promise<void>;
};

function initials(name: string) {
  return name.split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]?.toUpperCase()).join("") || "ET";
}

function money(value: string | number | null | undefined) {
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(Number(value || 0));
}

function statusLabel(value: string) {
  return value.replaceAll("_", " ").toLowerCase().replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function Status({ value }: { value: string }) {
  return <span className={`tourist-status tourist-status--${value.toLowerCase().replaceAll("_", "-")}`}>{statusLabel(value)}</span>;
}

function EmptyState({ title, description, href, action }: { title: string; description: string; href: string; action: string }) {
  return (
    <div className="tourist-empty-state">
      <span className="tourist-empty-state__icon" aria-hidden="true">✦</span>
      <div><strong>{title}</strong><p>{description}</p></div>
      <Link href={href} className="tourist-text-link">{action} <span aria-hidden="true">↗</span></Link>
    </div>
  );
}

export function TouristDashboard({ user, data, loading, error, onRefresh, onLogout }: Props) {
  const today = cairoDateString();
  const bookings = data?.bookings ?? [];
  const favorites = data?.favorites ?? [];
  const activeBookings = bookings
    .filter((booking) => dateOnly(booking.endDate) >= today && ["PENDING_AGENCY", "CONFIRMED"].includes(booking.status))
    .sort((a, b) => dateOnly(a.startDate).localeCompare(dateOnly(b.startDate)));
  const nextBooking = activeBookings[0];
  const pendingBookings = bookings.filter((booking) => booking.status === "PENDING_AGENCY").length;
  const firstName = user.name.trim().split(/\s+/)[0] || "traveller";

  return (
    <div className="tourist-dashboard">
      <aside className="tourist-sidebar" aria-label="Tourist workspace">
        <Link href="/" className="tourist-brand" aria-label="Egypt Tour home">egypt<span>tour</span><i>.</i></Link>
        <div className="tourist-sidebar__caption">YOUR TRAVEL SPACE</div>
        <nav className="tourist-nav" aria-label="Tourist navigation">
          <a href="#tourist-overview" className="tourist-nav__link is-active"><span aria-hidden="true">⌂</span>Overview</a>
          <a href="#my-trips" className="tourist-nav__link"><span aria-hidden="true">▣</span>My trips</a>
          <a href="#saved-guides" className="tourist-nav__link"><span aria-hidden="true">♡</span>Saved guides</a>
          <div className="tourist-nav__divider" />
          <div className="tourist-sidebar__caption tourist-sidebar__caption--explore">DISCOVER EGYPT</div>
          <Link href="/destinations" className="tourist-nav__link"><span aria-hidden="true">⌖</span>Destinations</Link>
          <Link href="/guides" className="tourist-nav__link"><span aria-hidden="true">♙</span>Local guides</Link>
          <Link href="/tours" className="tourist-nav__link"><span aria-hidden="true">✧</span>Experiences</Link>
        </nav>
        <div className="tourist-sidebar__bottom">
          <div className="tourist-sidebar-promo">
            <span className="tourist-sidebar-promo__spark" aria-hidden="true">✦</span>
            <strong>Make Egypt yours.</strong>
            <p>Find the people and places that make a trip unforgettable.</p>
            <Link href="/guides">Meet your guide <span aria-hidden="true">↗</span></Link>
          </div>
          <Link href="/profile" className="tourist-account">
            <span className="tourist-avatar">{initials(user.name)}</span>
            <span className="tourist-account__details"><strong>{user.name}</strong><small>{user.email}</small></span>
            <span className="tourist-account__arrow" aria-hidden="true">↗</span>
          </Link>
          <button className="tourist-signout" onClick={() => void onLogout()}><span aria-hidden="true">↪</span> Sign out</button>
        </div>
      </aside>

      <main className="tourist-main" id="tourist-overview">
        <header className="tourist-topbar">
          <div className="tourist-breadcrumb"><span>EgyptTour</span><b>/</b><strong>My travel space</strong></div>
          <div className="tourist-topbar__actions">
            <button className="tourist-refresh" onClick={() => void onRefresh()} disabled={loading} aria-label="Refresh dashboard"><span aria-hidden="true">↻</span><span>Refresh</span></button>
            <Link href="/profile" className="tourist-topbar-profile"><span className="tourist-avatar tourist-avatar--small">{initials(user.name)}</span><span>My profile</span></Link>
            <button className="tourist-mobile-signout" onClick={() => void onLogout()} aria-label="Sign out" title="Sign out">↪</button>
          </div>
        </header>

        <div className="tourist-content">
          <div className="tourist-greeting-row">
            <div><p className="tourist-eyebrow">YOUR EGYPT, YOUR WAY</p><h1>Welcome back, {firstName}<span>.</span></h1><p className="tourist-greeting-copy">Your next great story is just around the corner.</p></div>
            <Link href="/destinations" className="tourist-outline-button">Explore Egypt <span aria-hidden="true">↗</span></Link>
          </div>

          {error && <div className="tourist-alert" role="alert"><span>{error}</span><button onClick={() => void onRefresh()}>Try again</button></div>}

          <section className="tourist-hero" aria-label="Explore Egypt">
            <Image src="/images/egypt/giza-hero.webp" alt="The Pyramids of Giza at golden hour" fill priority sizes="(max-width: 900px) 100vw, 1200px" className="tourist-hero__image" />
            <div className="tourist-hero__shade" />
            <div className="tourist-hero__content">
              <span className="tourist-hero__kicker"><i /> MADE FOR YOUR KIND OF TRAVEL</span>
              <h2>More than a destination.<br /><em>A story to live.</em></h2>
              <p>From timeless wonders to hidden local gems, discover Egypt through the people who call it home.</p>
              <div className="tourist-hero__actions"><Link href="/destinations" className="tourist-primary-button">Explore destinations <span aria-hidden="true">↗</span></Link><Link href="/guides" className="tourist-hero__secondary">Meet local guides <span aria-hidden="true">→</span></Link></div>
            </div>
            <div className="tourist-hero__note"><span>01 / 04</span><b>THE LAND OF STORIES</b></div>
          </section>

          <section className="tourist-stat-grid" aria-label="Your travel summary">
            <article className="tourist-stat-card"><span className="tourist-stat-icon tourist-stat-icon--sand" aria-hidden="true">▣</span><div><small>All bookings</small><strong>{loading ? "—" : bookings.length}</strong><span>Every trip request in one place</span></div></article>
            <article className="tourist-stat-card"><span className="tourist-stat-icon tourist-stat-icon--sage" aria-hidden="true">◷</span><div><small>Upcoming journeys</small><strong>{loading ? "—" : activeBookings.length}</strong><span>Trips still ahead of you</span></div></article>
            <article className="tourist-stat-card"><span className="tourist-stat-icon tourist-stat-icon--rose" aria-hidden="true">♡</span><div><small>Saved local guides</small><strong>{loading ? "—" : favorites.length}</strong><span>Your personal shortlist</span></div></article>
            <article className="tourist-stat-card"><span className="tourist-stat-icon tourist-stat-icon--blue" aria-hidden="true">✧</span><div><small>Awaiting confirmation</small><strong>{loading ? "—" : pendingBookings}</strong><span>Requests with our partners</span></div></article>
          </section>

          <section className="tourist-feature-grid">
            <article className="tourist-next-trip" id="my-trips">
              <div className="tourist-section-heading"><div><p className="tourist-eyebrow">ON THE HORIZON</p><h2>Your next journey</h2></div><Link href="/tours" className="tourist-text-link">All experiences <span aria-hidden="true">↗</span></Link></div>
              {loading ? <div className="tourist-loading-card"><span /><span /><span /></div> : nextBooking ? (
                <div className="tourist-next-trip__body">
                  <div className="tourist-next-trip__visual"><Image src="/images/egypt/luxor.webp" alt="Ancient Egyptian temple columns" fill sizes="(max-width: 900px) 100vw, 360px" /></div>
                  <div className="tourist-next-trip__details">
                    <div className="tourist-next-trip__meta"><span className="tourist-date-chip">{formatCairoDate(nextBooking.startDate)}</span><Status value={nextBooking.status} /></div>
                    <h3>{nextBooking.tour?.name || `A day with ${nextBooking.guide.name}`}</h3>
                    <p className="tourist-next-trip__guide">Hosted by <strong>{nextBooking.guide.name}</strong></p>
                    <div className="tourist-next-trip__footer"><span>{formatCairoDate(nextBooking.startDate)} – {formatCairoDate(nextBooking.endDate)}</span><strong>{money(nextBooking.finalPrice || nextBooking.estimatedPrice)}</strong></div>
                    <Link href={nextBooking.tour?.id ? `/tours/${nextBooking.tour.id}` : nextBooking.guide.id ? `/guides/${nextBooking.guide.id}` : "/guides"} className="tourist-text-link">View details <span aria-hidden="true">↗</span></Link>
                  </div>
                </div>
              ) : (
                <EmptyState title="Your first Egyptian adventure is waiting" description="Browse handpicked experiences and meet trusted local guides to start planning." href="/tours" action="Find an experience" />
              )}
            </article>

            <article className="tourist-saved-panel" id="saved-guides">
              <div className="tourist-section-heading"><div><p className="tourist-eyebrow">PEOPLE MAKE THE PLACE</p><h2>Saved guides</h2></div><Link href="/guides" className="tourist-icon-link" aria-label="Browse all guides">↗</Link></div>
              {loading ? <div className="tourist-loading-list"><span /><span /><span /></div> : favorites.length ? (
                <div className="tourist-saved-list">{favorites.slice(0, 4).map((item) => <Link href={`/guides/${item.guide.id}`} className="tourist-saved-guide" key={item.id}><span className="tourist-guide-avatar">{initials(item.guide.name)}</span><span className="tourist-saved-guide__copy"><strong>{item.guide.name}</strong><small>{item.guide.agency?.name || "Independent local guide"}</small></span><span className="tourist-saved-guide__arrow" aria-hidden="true">→</span></Link>)}</div>
              ) : <EmptyState title="Your shortlist starts here" description="Save guides whose stories and expertise inspire you." href="/guides" action="Discover guides" />}
            </article>
          </section>

          <section className="tourist-bookings-section">
            <div className="tourist-section-heading"><div><p className="tourist-eyebrow">YOUR TRAVEL JOURNAL</p><h2>Recent booking activity</h2></div><Link href="/tours" className="tourist-text-link">Browse experiences <span aria-hidden="true">↗</span></Link></div>
            {loading ? <div className="tourist-loading-list"><span /><span /><span /></div> : bookings.length ? (
              <div className="tourist-booking-table-wrap"><table className="tourist-booking-table"><thead><tr><th>EXPERIENCE</th><th>DATES</th><th>LOCAL GUIDE</th><th>STATUS</th><th className="is-right">TOTAL</th></tr></thead><tbody>{bookings.slice(0, 5).map((booking) => <tr key={booking.id}><td><strong>{booking.tour?.name || "Private guide experience"}</strong><small>{booking.agency?.name || "Independent guide"}</small></td><td>{formatCairoDate(booking.startDate)}<small>to {formatCairoDate(booking.endDate)}</small></td><td>{booking.guide.name}</td><td><Status value={booking.status} /></td><td className="is-right"><strong>{money(booking.finalPrice || booking.estimatedPrice)}</strong></td></tr>)}</tbody></table></div>
            ) : <EmptyState title="No bookings just yet" description="When you request an experience, you will be able to follow every update here." href="/tours" action="Explore experiences" />}
          </section>

          <section className="tourist-discover-section">
            <div className="tourist-section-heading"><div><p className="tourist-eyebrow">A COUNTRY OF MANY WORLDS</p><h2>Where will you go next?</h2></div><Link href="/destinations" className="tourist-text-link">All destinations <span aria-hidden="true">↗</span></Link></div>
            <div className="tourist-destination-grid">
              <Link href="/destinations" className="tourist-destination-card tourist-destination-card--wide"><Image src="/images/egypt/cairo.webp" alt="Cairo cityscape" fill sizes="(max-width: 700px) 100vw, 50vw" /><span className="tourist-destination-card__shade" /><span className="tourist-destination-card__copy"><small>HISTORY MEETS THE EVERYDAY</small><strong>Cairo & Giza</strong><i>Explore the capital ↗</i></span></Link>
              <Link href="/destinations" className="tourist-destination-card"><Image src="/images/egypt/luxor.webp" alt="Luxor ancient temples" fill sizes="(max-width: 700px) 100vw, 25vw" /><span className="tourist-destination-card__shade" /><span className="tourist-destination-card__copy"><small>THE WORLD&apos;S GREATEST OPEN-AIR MUSEUM</small><strong>Luxor</strong><i>Discover Luxor ↗</i></span></Link>
              <Link href="/destinations" className="tourist-destination-card"><Image src="/images/egypt/aswan.webp" alt="The Nile in Aswan" fill sizes="(max-width: 700px) 100vw, 25vw" /><span className="tourist-destination-card__shade" /><span className="tourist-destination-card__copy"><small>THE NILE AT ITS MOST PEACEFUL</small><strong>Aswan</strong><i>Discover Aswan ↗</i></span></Link>
            </div>
          </section>

          <footer className="tourist-footer"><span>EGYPTTOUR · MADE FOR CURIOUS TRAVELLERS</span><div><Link href="/guides">Find a guide</Link><Link href="/destinations">Destinations</Link><Link href="/profile">Account settings</Link></div></footer>
        </div>
      </main>
    </div>
  );
}

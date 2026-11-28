import Link from "next/link";

export function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="footer-inner">
        <div className="footer-brand-block">
          <Link className="brand brand-footer" href="/">Egypt<span>Tour</span></Link>
          <p>Local knowledge, thoughtful journeys, and more ways to meet Egypt.</p>
        </div>
        <div className="footer-links">
          <div><span className="footer-label">Explore</span><Link href="/tours">Tours</Link><Link href="/guides">Local guides</Link><Link href="/destinations">Destinations</Link></div>
          <div><span className="footer-label">Your account</span><Link href="/login">Log in</Link><Link href="/register">Create account</Link><Link href="/register/agency">Partner with us</Link></div>
        </div>
      </div>
      <div className="footer-bottom"><span>© Egypt Tour</span><span>Made for discovering Egypt</span></div>
    </footer>
  );
}

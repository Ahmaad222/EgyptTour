import Link from "next/link";
import { t, type Locale } from "@/lib/i18n";

export function SiteFooter({ locale }: { locale: Locale }) {
  return (
    <footer className="site-footer">
      <div className="footer-inner">
        <div className="footer-brand-block">
          <Link className="brand brand-footer" href="/">Egypt<span>Tour</span></Link>
          <p>{t(locale, "footer.tagline")}</p>
        </div>
        <div className="footer-links">
          <div><span className="footer-label">{t(locale, "footer.explore")}</span><Link href="/tours">{t(locale, "nav.tours")}</Link><Link href="/guides">{t(locale, "nav.guides")}</Link><Link href="/destinations">{t(locale, "nav.destinations")}</Link></div>
          <div><span className="footer-label">{t(locale, "footer.account")}</span><Link href="/login">{t(locale, "nav.login")}</Link><Link href="/register">{t(locale, "footer.createAccount")}</Link><Link href="/register/agency">{t(locale, "footer.partner")}</Link></div>
        </div>
      </div>
      <div className="footer-bottom"><span>© Egypt Tour</span><span>{t(locale, "footer.madeFor")}</span></div>
    </footer>
  );
}

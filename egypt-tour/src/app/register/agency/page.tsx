import { Header } from "@/components/header";
import { AgencyRegisterForm } from "@/components/agency-register-form";
import { getLocale } from "@/lib/locale";
import { t } from "@/lib/i18n";

export const instant = false;

export default async function AgencyRegisterPage() {
  const locale = await getLocale();
  return <><Header/><main className="page-shell"><p className="eyebrow">{t(locale, "agency.eyebrow")}</p><h1 className="page-title">{t(locale, "agency.title")}</h1><p className="page-intro">{t(locale, "agency.intro")}</p><div style={{maxWidth:640}}><AgencyRegisterForm locale={locale}/></div></main></>;
}

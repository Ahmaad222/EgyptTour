import Link from "next/link";
import { Header } from "@/components/header";
import { getLocale } from "@/lib/locale";

export const instant = false;

export default async function NotFound() {
  const locale = await getLocale();
  return <>
    <Header />
    <main className="page-shell">
      <p className="eyebrow">404 · {locale === "ar" ? "الصفحة غير موجودة" : "PAGE NOT FOUND"}</p>
      <h1 className="page-title">{locale === "ar" ? "لم نعثر على هذه الصفحة." : "We couldn't find that page."}</h1>
      <p className="page-intro">{locale === "ar" ? "قد يكون الرابط قديماً أو أن الصفحة انتقلت إلى مكان آخر." : "The link may be out of date, or the page may have moved."}</p>
      <Link className="button button-dark" href="/">{locale === "ar" ? "العودة إلى الرئيسية" : "Back to homepage"} <span aria-hidden="true">↗</span></Link>
    </main>
  </>;
}

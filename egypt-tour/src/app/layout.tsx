import type { Metadata } from "next";
import { connection } from "next/server";
import { getLocale } from "@/lib/locale";
import type { ReactNode } from "react";
import { SiteFooter } from "@/components/site-footer";
import "./globals.css";

export const metadata: Metadata = {
  title: "Egypt Tour | Discover Egypt with local guides",
  description: "Explore Egypt, compare local journeys, and request a booking with guides from trusted local agencies.",
};

export default async function RootLayout({ children }: { children: ReactNode }) {
  await connection();
  const locale = await getLocale();
  return (
    <html lang={locale} dir={locale === "ar" ? "rtl" : "ltr"} className="h-full antialiased" data-scroll-behavior="smooth">
      <body className="min-h-full flex flex-col">
        <div className="site-content">{children}</div>
        <SiteFooter locale={locale} />
      </body>
    </html>
  );
}

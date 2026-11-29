import type { Metadata } from "next";
import type { ReactNode } from "react";
import { SiteFooter } from "@/components/site-footer";
import "./globals.css";

export const metadata: Metadata = {
  title: "Egypt Tour | Discover Egypt with local guides",
  description: "Explore Egypt, compare local journeys, and request a booking with guides from trusted local agencies.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className="h-full antialiased" data-scroll-behavior="smooth">
      <body className="min-h-full flex flex-col">
        <div className="site-content">{children}</div>
        <SiteFooter />
      </body>
    </html>
  );
}

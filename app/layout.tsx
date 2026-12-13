import type { Metadata, Viewport } from "next";
import "./globals.css";
import { getLocale } from "@/lib/locale";
import { getSetting } from "@/lib/db";
import { RegisterServiceWorker } from "@/components/register-sw";

export const metadata: Metadata = {
  title: {
    default: "Transport Marketplace Bangladesh",
    template: "%s · TMBD",
  },
  description:
    "Post transport orders, compare verified transporter bids, and manage delivery across Bangladesh.",
  manifest: "/manifest.webmanifest",
  applicationName: "TMBD",
  appleWebApp: { capable: true, title: "TMBD", statusBarStyle: "default" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#0f2347",
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const locale = await getLocale();
  let siteName = "Transport Marketplace Bangladesh";
  try {
    siteName = getSetting(locale === "bn" ? "site_name_bn" : "site_name_en", siteName);
  } catch {
    /* database not ready on first paint */
  }
  return (
    <html lang={locale} className={locale === "bn" ? "font-bangla" : "font-sans"}>
      <body>
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:absolute focus:left-3 focus:top-3 focus:z-50 focus:rounded-lg focus:bg-navy-900 focus:px-4 focus:py-2 focus:text-white"
        >
          {locale === "bn" ? "মূল কনটেন্টে যান" : "Skip to content"}
        </a>
        <div id="main">{children}</div>
        <RegisterServiceWorker />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify({ "@context": "https://schema.org", "@type": "Organization", name: siteName }) }}
        />
      </body>
    </html>
  );
}

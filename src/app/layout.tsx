import type { Metadata } from "next";
import Script from "next/script";
import { Cormorant_Garamond, Jost } from "next/font/google";
import "./globals.css";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { SmoothScrollProvider } from "@/components/SmoothScroll";
import GiftCardPopup from "@/components/GiftCardPopup";
import { AttributionCapture } from "@/components/AttributionCapture";
import { JsonLd } from "@/components/JsonLd";
import { AnalyticsScripts } from "@/components/AnalyticsScripts";
import { SITE, buildMetadata, localBusinessJsonLd, webSiteJsonLd } from "@/lib/seo";
import { allServices } from "@/lib/services";

const cormorant = Cormorant_Garamond({
  variable: "--font-cormorant",
  subsets: ["latin"],
  weight: ["300", "400", "500"],
  style: ["normal", "italic"],
  display: "swap",
});

const jost = Jost({
  variable: "--font-jost",
  subsets: ["latin"],
  weight: ["300", "400", "500", "600"],
  display: "swap",
});

// The homepage is a client component and cannot export its own metadata, so
// the root layout's metadata IS the homepage's. Every other route overrides
// title/description/canonical via its own page-level metadata.
export const metadata: Metadata = {
  metadataBase: new URL(SITE.url),
  ...buildMetadata({
    title: "Med Spa Prosper TX | Surgeon-Led | Rejuvenate & Refine",
    description:
      "Surgeon-led med spa in Prosper TX. Dr. Robledo personally oversees every treatment. Botox, lasers, RF microneedling, IV therapy. Book your visit.",
    path: "/",
  }),
  appleWebApp: {
    title: "Rejuvenate & Refine",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      data-scroll-behavior="smooth"
      className={`${cormorant.variable} ${jost.variable} antialiased`}
    >
      <head>
        <Script
          src="https://plausible.io/js/pa-DoN3F6rZg4AKPGpYb8XSp.js"
          strategy="afterInteractive"
          async
        />
        <Script id="plausible-init" strategy="afterInteractive">
          {`window.plausible=window.plausible||function(){(plausible.q=plausible.q||[]).push(arguments)},plausible.init=plausible.init||function(i){plausible.o=i||{}};plausible.init()`}
        </Script>
        <AnalyticsScripts />
      </head>
      <body className="min-h-screen flex flex-col">
        <JsonLd
          data={[
            localBusinessJsonLd(
              allServices.map((s) => ({ name: s.h1, slug: s.slug })),
            ),
            webSiteJsonLd(),
          ]}
        />
        <SmoothScrollProvider>
          <a href="#main" className="skip-to-content">Skip to content</a>
          <Header />
          <main id="main" className="flex-1 pt-20">{children}</main>
          <Footer />
        </SmoothScrollProvider>
        <AttributionCapture />
        <GiftCardPopup />
        <Script
          id="podium-widget"
          src="https://connect.podium.com/widget.js#ORG_TOKEN=d2bf1ccf-1dc3-4485-a8ca-b78fe8bebd3b"
          data-organization-api-token="d2bf1ccf-1dc3-4485-a8ca-b78fe8bebd3b"
          strategy="afterInteractive"
        />
      </body>
    </html>
  );
}

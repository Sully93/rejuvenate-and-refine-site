import type { Metadata } from "next";
import Script from "next/script";
import { Cormorant_Garamond, Jost } from "next/font/google";
import "./globals.css";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { SmoothScrollProvider } from "@/components/SmoothScroll";
import { BoulevardWidget } from "@/components/BoulevardWidget";
import GiftCardPopup from "@/components/GiftCardPopup";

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

export const metadata: Metadata = {
  title: "Rejuvenate & Refine | Med Spa in Prosper, TX",
  description:
    "Board-certified surgeon-led med spa in Prosper, TX. Botox, fillers, laser treatments, and wellness services. Experience medical excellence with a personal touch.",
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
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin=""
        />
        <link
          href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,400;0,500;1,400&family=Jost:wght@400;500&display=swap"
          rel="stylesheet"
        />
        <Script
          src="https://plausible.io/js/pa-DoN3F6rZg4AKPGpYb8XSp.js"
          strategy="afterInteractive"
          async
        />
        <Script id="plausible-init" strategy="afterInteractive">
          {`window.plausible=window.plausible||function(){(plausible.q=plausible.q||[]).push(arguments)},plausible.init=plausible.init||function(i){plausible.o=i||{}};plausible.init()`}
        </Script>
      </head>
      <body className="min-h-screen flex flex-col">
        <SmoothScrollProvider>
          <a href="#main" className="skip-to-content">Skip to content</a>
          <Header />
          <main id="main" className="flex-1 pt-20">{children}</main>
          <Footer />
          <BoulevardWidget />
        </SmoothScrollProvider>
        <GiftCardPopup />
        <Script src="/chatbot/chat-widget.js" strategy="afterInteractive" />
      </body>
    </html>
  );
}

import Script from "next/script";

const GA4_ID_RE = /^G-[A-Z0-9]+$/i;
const META_PIXEL_ID_RE = /^\d+$/;

function readPublicId(value: string | undefined, pattern: RegExp) {
  const trimmed = value?.trim() ?? "";
  return pattern.test(trimmed) ? trimmed : "";
}

/**
 * Optional GA4 and Meta Pixel tags. Renders nothing when the matching
 * NEXT_PUBLIC_* env var is unset or invalid, so local and preview builds
 * stay free of broken third-party scripts.
 */
export function AnalyticsScripts() {
  const ga4Id = readPublicId(
    process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID ??
      process.env.NEXT_PUBLIC_GA4_MEASUREMENT_ID,
    GA4_ID_RE,
  );
  const metaPixelId = readPublicId(
    process.env.NEXT_PUBLIC_META_PIXEL_ID,
    META_PIXEL_ID_RE,
  );

  return (
    <>
      {ga4Id ? (
        <>
          <Script
            src={`https://www.googletagmanager.com/gtag/js?id=${ga4Id}`}
            strategy="afterInteractive"
          />
          <Script id="ga4-init" strategy="afterInteractive">
            {`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}window.gtag=gtag;gtag('js',new Date());gtag('config',${JSON.stringify(ga4Id)});`}
          </Script>
        </>
      ) : null}
      {metaPixelId ? (
        <>
          <Script id="meta-pixel" strategy="afterInteractive">
            {`!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');fbq('init',${JSON.stringify(metaPixelId)});fbq('track','PageView');`}
          </Script>
          <noscript>
            {/* Meta's noscript pixel is a 1x1 tracking beacon, not content. */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              height={1}
              width={1}
              style={{ display: "none" }}
              src={`https://www.facebook.com/tr?id=${encodeURIComponent(metaPixelId)}&ev=PageView&noscript=1`}
              alt=""
            />
          </noscript>
        </>
      ) : null}
    </>
  );
}

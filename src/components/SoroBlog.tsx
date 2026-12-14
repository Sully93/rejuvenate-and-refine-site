"use client";

import { useEffect } from "react";

const SORO_EMBED_URL =
  "https://app.trysoro.com/api/embed/b0f1cb4f-ac79-40d0-8a34-87dbf4ccc07c";

/**
 * Soro blog feed. Articles are published from Soro and open in place at
 * /blog?post=<slug>.
 *
 * The embed script looks for #soro-blog once, when it runs. next/script loads
 * a given src only once per visit, which would leave the feed blank after
 * client-side navigation, so the script is added on every mount instead.
 *
 * The section stays hidden while the feed has no articles (see globals.css).
 */
export function SoroBlog() {
  useEffect(() => {
    const script = document.createElement("script");
    script.src = SORO_EMBED_URL;
    script.async = true;
    document.body.appendChild(script);

    return () => {
      script.remove();
      // The embed adds its structured data to <head>; drop it with the page.
      document.getElementById("soro-blog-jsonld")?.remove();
    };
  }, []);

  return (
    <section className="soro-section bg-cream" aria-label="Latest articles">
      <div className="mx-auto max-w-[75rem] px-6 py-16 md:py-20">
        <div id="soro-blog" />
      </div>
    </section>
  );
}

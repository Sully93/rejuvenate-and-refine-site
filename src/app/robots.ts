import type { MetadataRoute } from "next";
import { SITE, absoluteUrl } from "@/lib/seo";

export default function robots(): MetadataRoute.Robots {
  return {
    // Allow all crawlers — including AI crawlers (GPTBot, ClaudeBot,
    // PerplexityBot) for Generative Engine Optimization. Block the internal
    // test page and API routes.
    rules: [{ userAgent: "*", allow: "/", disallow: ["/button-test", "/api/"] }],
    sitemap: absoluteUrl("/sitemap.xml"),
    host: SITE.url,
  };
}

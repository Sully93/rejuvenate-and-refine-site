import type { MetadataRoute } from "next";
import { absoluteUrl } from "@/lib/seo";
import { allServiceSlugs } from "@/lib/services";

// Blog slugs are hardcoded (not read from the filesystem) so the sitemap works
// the same in the Cloudflare worker as it does locally. Add new posts here.
const BLOG_SLUGS = [
  "your-face-doesnt-age-evenly",
  "dark-spots-melasma-truth",
  "scale-worst-way-measure-body",
  "what-starts-declining-in-your-30s",
];

const STATIC_PATHS = [
  "/",
  "/about",
  "/services",
  "/membership",
  "/blog",
  "/contact",
  "/privacy-policy",
  "/terms-of-service",
];

export default function sitemap(): MetadataRoute.Sitemap {
  const lastModified = new Date();
  const servicePaths = allServiceSlugs.map((slug) => `/services/${slug}`);
  const blogPaths = BLOG_SLUGS.map((slug) => `/blog/${slug}`);

  return [...STATIC_PATHS, ...servicePaths, ...blogPaths].map((path) => ({
    url: absoluteUrl(path),
    lastModified,
    changeFrequency: path === "/" || path === "/blog" ? "weekly" : "monthly",
    priority: path === "/" ? 1 : path.startsWith("/services") ? 0.8 : 0.6,
  }));
}

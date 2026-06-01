import type { Metadata } from "next";
import BlogPost from "./article";
import { JsonLd } from "@/components/JsonLd";
import { buildMetadata, articleJsonLd, breadcrumbJsonLd, type ArticleMeta } from "@/lib/seo";

const PATH = "/blog/your-face-doesnt-age-evenly";
const DESCRIPTION =
  "Wrinkles are the last stage of facial aging, not the first. Dr. Robledo explains what's really changing beneath your skin. R&R, Prosper TX.";

// TODO(client): confirm real datePublished / dateModified.
const article: ArticleMeta = {
  headline: "Your Face Doesn't Age Evenly, and Most Treatments Miss the Point",
  description: DESCRIPTION,
  image: "/images/blog 1.webp",
  datePublished: "2026-04-08",
  dateModified: "2026-05-12",
  path: PATH,
};

export const metadata: Metadata = buildMetadata({
  title: "How Your Face Actually Ages | Rejuvenate & Refine",
  description: DESCRIPTION,
  path: PATH,
  ogImage: article.image,
  type: "article",
});

export default function Page() {
  return (
    <>
      <JsonLd
        data={[
          articleJsonLd(article),
          breadcrumbJsonLd([
            { name: "Home", path: "/" },
            { name: "Blog", path: "/blog" },
            { name: article.headline, path: PATH },
          ]),
        ]}
      />
      <BlogPost />
    </>
  );
}

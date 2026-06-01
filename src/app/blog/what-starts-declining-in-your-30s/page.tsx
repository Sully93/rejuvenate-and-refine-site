import type { Metadata } from "next";
import BlogPost from "./article";
import { JsonLd } from "@/components/JsonLd";
import { buildMetadata, articleJsonLd, breadcrumbJsonLd, type ArticleMeta } from "@/lib/seo";

const PATH = "/blog/what-starts-declining-in-your-30s";
const DESCRIPTION =
  "The biology of aging starts earlier than most expect. Dr. Robledo explains what begins changing in your 30s. R&R, Prosper TX.";

// TODO(client): confirm real datePublished / dateModified.
const article: ArticleMeta = {
  headline: "What Starts Declining in Your 30s That Nobody Warns You About",
  description: DESCRIPTION,
  image: "/images/blog 4.webp",
  datePublished: "2026-04-15",
  dateModified: "2026-05-15",
  path: PATH,
};

export const metadata: Metadata = buildMetadata({
  title: "What Declines In Your 30s | R&R Prosper TX",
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

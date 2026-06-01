import type { Metadata } from "next";
import BlogPost from "./article";
import { JsonLd } from "@/components/JsonLd";
import { buildMetadata, articleJsonLd, breadcrumbJsonLd, type ArticleMeta } from "@/lib/seo";

const PATH = "/blog/scale-worst-way-measure-body";
const DESCRIPTION =
  "Body weight tells you almost nothing about health or how your body looks. Dr. Robledo explains what actually matters. R&R, Prosper TX.";

// TODO(client): confirm real datePublished / dateModified.
const article: ArticleMeta = {
  headline: "Why the Scale Is the Worst Way to Measure Your Body",
  description: DESCRIPTION,
  image: "/images/blog 3.webp",
  datePublished: "2026-05-06",
  dateModified: "2026-05-22",
  path: PATH,
};

export const metadata: Metadata = buildMetadata({
  title: "Why the Scale Lies About Your Body | R&R Prosper",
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

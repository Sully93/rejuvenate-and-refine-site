import type { Metadata } from "next";
import BlogPost from "./article";
import { JsonLd } from "@/components/JsonLd";
import { buildMetadata, articleJsonLd, breadcrumbJsonLd, type ArticleMeta } from "@/lib/seo";

const PATH = "/blog/dark-spots-melasma-truth";
const DESCRIPTION =
  "Melasma is one of the most mismanaged skin conditions in aesthetics. Dr. Robledo explains why your dark spots keep returning. R&R, Prosper TX.";

// TODO(client): confirm real datePublished / dateModified.
const article: ArticleMeta = {
  headline: "Why Your Dark Spots Keep Coming Back (The Melasma Truth Most Patients Never Hear)",
  description: DESCRIPTION,
  image: "/images/blog 2.webp",
  datePublished: "2026-04-15",
  dateModified: "2026-05-15",
  path: PATH,
  wordCount: 1212,
  about: ["Melasma", "Hyperpigmentation"],
};

export const metadata: Metadata = buildMetadata({
  title: "Why Your Melasma Keeps Coming Back | R&R Prosper",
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

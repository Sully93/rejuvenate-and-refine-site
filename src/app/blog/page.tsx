import type { Metadata } from "next";
import BlogPage from "./blog-content";
import { JsonLd } from "@/components/JsonLd";
import { buildMetadata, breadcrumbJsonLd } from "@/lib/seo";

export const metadata: Metadata = buildMetadata({
  title: "The Doctor's Journal | Rejuvenate & Refine",
  description:
    "The Doctor's Journal: evidence-based skin, aging, and wellness insights from Dr. Robledo at Rejuvenate & Refine in Prosper, TX.",
  path: "/blog",
});

export default function Page() {
  return (
    <>
      <JsonLd
        data={breadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "Blog", path: "/blog" },
        ])}
      />
      <BlogPage />
    </>
  );
}

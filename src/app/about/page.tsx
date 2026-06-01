import type { Metadata } from "next";
import AboutPage from "./about-content";
import { JsonLd } from "@/components/JsonLd";
import { buildMetadata, physicianJsonLd, breadcrumbJsonLd } from "@/lib/seo";

export const metadata: Metadata = buildMetadata({
  title: "About Dr. Rosemarie Robledo | Med Spa Prosper TX",
  description:
    "Dr. Rosemarie Robledo is a double board-certified trauma surgeon and founder of Rejuvenate & Refine in Prosper TX. Meet the practice behind the work.",
  path: "/about",
});

export default function Page() {
  return (
    <>
      <JsonLd
        data={[
          physicianJsonLd(),
          breadcrumbJsonLd([
            { name: "Home", path: "/" },
            { name: "About", path: "/about" },
          ]),
        ]}
      />
      <AboutPage />
    </>
  );
}

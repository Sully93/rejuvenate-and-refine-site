import type { Metadata } from "next";
import ServicesPage from "./services-content";
import { JsonLd } from "@/components/JsonLd";
import { buildMetadata, breadcrumbJsonLd } from "@/lib/seo";

export const metadata: Metadata = buildMetadata({
  title: "Med Spa Services in Prosper, TX | Rejuvenate & Refine",
  description:
    "Explore med spa services in Prosper TX: Botox, Letybo, Dysport, laser, RF microneedling, IV, BHRT, weight loss. Personally supervised by Dr. Robledo.",
  path: "/services",
});

export default function Page() {
  return (
    <>
      <JsonLd
        data={breadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "Services", path: "/services" },
        ])}
      />
      <ServicesPage />
    </>
  );
}

import type { Metadata } from "next";
import MembershipContent from "./membership-content";
import { JsonLd } from "@/components/JsonLd";
import {
  SITE,
  buildMetadata,
  breadcrumbJsonLd,
  faqPageJsonLd,
  absoluteUrl,
} from "@/lib/seo";
import { MEMBERSHIP_FAQS } from "./membership-data";

export const metadata: Metadata = buildMetadata({
  title: "Med Spa Memberships in Prosper, TX | Rejuvenate & Refine",
  description:
    "Join a Rejuvenate & Refine membership in Prosper TX. Your monthly fee banks 1:1 into a personal wallet you can spend on any service, with member pricing on top.",
  path: "/membership",
});

// OfferCatalog describing the two membership tiers, so the page is eligible for
// rich results and AI-search citation of pricing.
const membershipOfferCatalogJsonLd = {
  "@context": "https://schema.org",
  "@type": "OfferCatalog",
  name: "Rejuvenate & Refine Memberships",
  url: absoluteUrl("/membership"),
  provider: { "@type": "MedicalBusiness", name: SITE.name, url: SITE.url },
  itemListElement: [
    {
      "@type": "Offer",
      name: "The Rejuvenate",
      description:
        "Tier 1 membership: $125/mo banks 1:1 into your wallet, plus 20% off skincare, 5% off services, $1.50 off per unit of neurotoxin, and a complimentary Mini Peel each quarter.",
      price: "125",
      priceCurrency: "USD",
      priceSpecification: {
        "@type": "UnitPriceSpecification",
        price: "125",
        priceCurrency: "USD",
        unitText: "MONTH",
      },
    },
    {
      "@type": "Offer",
      name: "The Refine",
      description:
        "Tier 2 membership: $275/mo banks 1:1 into your wallet, plus 20% off skincare, 10% off services, $3.00 off per unit of neurotoxin, a complimentary Mini Peel every month, and a welcome treatment.",
      price: "275",
      priceCurrency: "USD",
      priceSpecification: {
        "@type": "UnitPriceSpecification",
        price: "275",
        priceCurrency: "USD",
        unitText: "MONTH",
      },
    },
  ],
};

export default function Page() {
  return (
    <>
      <JsonLd
        data={[
          breadcrumbJsonLd([
            { name: "Home", path: "/" },
            { name: "Membership", path: "/membership" },
          ]),
          membershipOfferCatalogJsonLd,
          faqPageJsonLd(
            MEMBERSHIP_FAQS.map((f) => ({ q: f.question, a: f.answer })),
          ),
        ]}
      />
      <MembershipContent />
    </>
  );
}

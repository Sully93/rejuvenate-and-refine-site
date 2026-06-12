import type { Metadata } from "next";
import type { ServiceData } from "@/lib/service-types";

/**
 * Single source of truth for SEO: NAP, geo, social, and the org-level facts
 * that feed both <meta> tags and JSON-LD structured data.
 *
 * Editing anything here propagates to every page's metadata and schema.
 * See docs/seo-implementation-plan.md for the why.
 */

export const SITE = {
  name: "Rejuvenate & Refine",
  // Production domain (verified): the apex serves 200; the www host does NOT
  // resolve (NXDOMAIN). Canonical/OG/sitemap/schema all derive from this, so it
  // must match the served domain exactly — apex, no www, no trailing slash.
  url: "https://rejuvenateandrefine.com",
  description:
    "Surgeon-led med spa in Prosper, TX. Dr. Robledo personally oversees every treatment — Botox, lasers, RF microneedling, IV therapy, and wellness.",
  // Canonical NAP — use this exact format in every citation (fixes the
  // "Prairie Dr Suite 402" vs "Prairie Drive Ste 402" inconsistency).
  address: {
    streetAddress: "2120 Prairie Drive, Suite 402",
    addressLocality: "Prosper",
    addressRegion: "TX",
    postalCode: "75078",
    addressCountry: "US",
  },
  geo: { latitude: 33.2257381, longitude: -96.8337027 },
  telephone: { display: "(469) 397-0434", e164: "+14693970434" },
  email: "info@rejuvenateandrefine.com",
  priceRange: "$$$",
  // Default social share image — a 1200×630 crop of hero.jpg (the chosen
  // image), optimized for link previews. Swap for a branded card later if desired.
  ogImage: "/images/og-default.jpg",
  // TODO(client): confirm these handles are correct before relying on sameAs.
  sameAs: [
    "https://www.facebook.com/rejuvenateandrefinemedspa",
    "https://www.instagram.com/rejuvenateandrefinemedspa",
    "https://www.tiktok.com/@rejuvenateandrefine",
  ],
} as const;

/**
 * Reviews aggregate — surfaced in LocalBusiness schema.
 * UPDATE MONTHLY from real Google Business Profile data (Google re-reads this
 * on every crawl). As reviews grow 65 → 73 → 95+, bump reviewCount here.
 */
export const REVIEWS = { ratingValue: "5.0", reviewCount: 65 } as const;

export const DOCTOR = {
  name: "Dr. Rosemarie Robledo",
  jobTitle: "Founder & Medical Director",
  image: "/images/DrRobledo.jpg",
  // TODO(client): name the specific board(s) — "Double board-certified" needs
  // the actual board names for YMYL/E-E-A-T credibility.
  medicalSpecialty: ["Surgery", "Trauma Surgery", "Aesthetic Medicine"],
  knowsAbout: [
    "Laser skin rejuvenation",
    "RF microneedling",
    "Neuromodulators",
    "Dermal fillers",
    "PRP and PRF therapy",
    "Medical weight loss",
    "Hormone optimization",
  ],
  description:
    "Double board-certified trauma surgeon and founder of Rejuvenate & Refine in Prosper, TX. Developed proprietary laser and RF microneedling protocols, personally overseeing every treatment plan.",
} as const;

/** Stable @id for the business node — referenced across all schema blocks. */
export const BUSINESS_ID = `${SITE.url}/#business`;

/**
 * Per-service SEO title + meta description, keyed by ServiceData.slug.
 * Titles are the exact playbook mapping (hand-tuned under ~60 chars; "R&R" is
 * used where the full name would overflow). Descriptions are under 155 chars,
 * lead with the primary keyword + "Prosper TX", and end with a CTA.
 */
export const SERVICE_SEO: Record<string, { title: string; description: string }> = {
  neuromodulators: {
    title: "Botox, Letybo & Dysport Prosper TX | Rejuvenate & Refine",
    description:
      "Botox, Letybo and Dysport in Prosper TX. Trauma surgeon Dr. Robledo selects the right product for your face. Natural results. Book at Rejuvenate & Refine.",
  },
  "dermal-fillers": {
    title: "Dermal Fillers & Lip Filler Prosper TX | R&R",
    description:
      "Conservative, surgeon-led dermal fillers in Prosper TX. Lips, cheeks, jawline, under-eyes. Natural volume, never overdone. Book at Rejuvenate & Refine.",
  },
  "prp-prf-therapy": {
    title: "PRP & PRF Therapy Prosper TX | Rejuvenate & Refine",
    description:
      "PRP and PRF therapy in Prosper TX. Your own platelets rejuvenate skin, restore hair, and speed healing. Surgeon-supervised. Book at Rejuvenate & Refine.",
  },
  "laser-hair-removal": {
    title: "Laser Hair Removal Prosper TX | Rejuvenate & Refine",
    description:
      "Long-term laser hair removal in Prosper TX. Safe for every skin type. Surgeon-supervised at Rejuvenate & Refine. Book your consultation today.",
  },
  "laser-skin-rejuvenation": {
    title: "Laser Skin Rejuvenation Prosper TX | Rejuvenate & Refine",
    description:
      "Laser skin rejuvenation in Prosper TX. PicoLO picosecond laser clears sun damage and uneven tone with minimal downtime. Book at Rejuvenate & Refine.",
  },
  "laser-vein-treatment": {
    title: "Laser Vein Treatment Prosper TX | Rejuvenate & Refine",
    description:
      "Laser vein treatment in Prosper TX. Clears spider veins and broken capillaries on face and legs. Surgeon-supervised. Book at Rejuvenate & Refine.",
  },
  "laser-tattoo-removal": {
    title: "Laser Tattoo Removal Prosper TX | Rejuvenate & Refine",
    description:
      "Laser tattoo removal in Prosper TX with the PicoLO picosecond laser. Removes ink of all colors. Surgeon-supervised plans. Book at Rejuvenate & Refine.",
  },
  "rf-microneedling": {
    title: "RF Microneedling Prosper TX (Silfirm X) | R&R",
    description:
      "RF Microneedling with Silfirm X in Prosper TX. Surgeon-developed protocol. Skin tightening, scar treatment, collagen renewal. Book at Rejuvenate & Refine.",
  },
  microneedling: {
    title: "Microneedling Prosper TX | Rejuvenate & Refine",
    description:
      "Medical microneedling in Prosper TX with optional PRP or PRF. Stimulates collagen and refines texture. Surgeon-supervised. Book at Rejuvenate & Refine.",
  },
  nightlase: {
    title: "NightLase Snoring Treatment Prosper TX | R&R",
    description:
      "NightLase laser snoring treatment in Prosper TX. Non-invasive, no CPAP, no surgery. Tightens tissue to reduce snoring. Book at Rejuvenate & Refine.",
  },
  "rf-body-contouring": {
    title: "RF Body Contouring Prosper TX | Rejuvenate & Refine",
    description:
      "RF body contouring in Prosper TX. Non-surgical skin tightening and contouring with no downtime. Surgeon-supervised. Book at Rejuvenate & Refine.",
  },
  "glacee-hydrodermabrasion": {
    title: "Glacée Facial Prosper TX (HydraFacial Alt) | R&R",
    description:
      "Glacée hydrodermabrasion facial in Prosper TX. An advanced HydraFacial alternative: deep cleanse, exfoliate, infuse. Book at Rejuvenate & Refine.",
  },
  "iv-therapy": {
    title: "IV Therapy & NAD+ Prosper TX | Rejuvenate & Refine",
    description:
      "IV therapy and NAD+ in Prosper TX. Immune, recovery, energy, hydration, and beauty drips. Physician-supervised. Book at Rejuvenate & Refine.",
  },
  "medical-weight-loss": {
    title: "Semaglutide & Tirzepatide Prosper TX | R&R",
    description:
      "Medical weight loss in Prosper TX with semaglutide and tirzepatide. Physician-supervised GLP-1 therapy at Rejuvenate & Refine. Book your consultation.",
  },
  "hormone-optimization": {
    title: "BHRT Hormone Therapy Prosper TX | Rejuvenate & Refine",
    description:
      "Bioidentical hormone therapy (BHRT) in Prosper TX. Restore energy, sleep, mood, and libido. Physician-supervised. Book at Rejuvenate & Refine.",
  },
  "pelvic-floor-wellness": {
    title: "Pelvic Floor Therapy Prosper TX | Rejuvenate & Refine",
    description:
      "Pelvic floor wellness in Prosper TX. Non-invasive postpartum recovery and pelvic floor restoration. Surgeon-supervised. Book at Rejuvenate & Refine.",
  },
  "wellness-supplementation": {
    title: "Wellness Supplements Prosper TX | Rejuvenate & Refine",
    description:
      "Physician-guided wellness supplementation in Prosper TX. Custom protocols based on your labs and goals. Book at Rejuvenate & Refine.",
  },
};

/** Turn a root-relative path into an absolute URL. */
export function absoluteUrl(path = "/"): string {
  return new URL(path, SITE.url).toString();
}

/**
 * Build a page's Metadata: canonical (self-referential), Open Graph, and
 * Twitter card. Pass the page's full <title> string and a path.
 */
export function buildMetadata(opts: {
  title: string;
  description: string;
  path: string;
  ogImage?: string;
  type?: "website" | "article";
  noindex?: boolean;
}): Metadata {
  const { title, description, path, ogImage = SITE.ogImage, type = "website", noindex } = opts;
  const canonical = absoluteUrl(path);
  return {
    title,
    description,
    alternates: { canonical },
    ...(noindex ? { robots: { index: false, follow: false } } : {}),
    openGraph: {
      type,
      url: canonical,
      title,
      description,
      siteName: SITE.name,
      locale: "en_US",
      images: [{ url: ogImage, width: 1200, height: 630 }],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [ogImage],
    },
  };
}

// ---------------------------------------------------------------------------
// JSON-LD builders. Each returns a plain object rendered via <JsonLd>.
// ---------------------------------------------------------------------------

export function localBusinessJsonLd(
  services?: { name: string; slug: string }[],
) {
  const node: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": ["MedicalBusiness", "LocalBusiness"],
    "@id": BUSINESS_ID,
    name: SITE.name,
    image: absoluteUrl(SITE.ogImage),
    url: SITE.url,
    telephone: SITE.telephone.e164,
    email: SITE.email,
    priceRange: SITE.priceRange,
    address: { "@type": "PostalAddress", ...SITE.address },
    geo: { "@type": "GeoCoordinates", ...SITE.geo },
    areaServed: ["Prosper", "Celina", "Frisco", "McKinney", "Aubrey"].map(
      (name) => ({ "@type": "City", name }),
    ),
    openingHoursSpecification: [
      { "@type": "OpeningHoursSpecification", dayOfWeek: ["Monday", "Tuesday"], opens: "00:00", closes: "00:00", description: "By Appointment" },
      { "@type": "OpeningHoursSpecification", dayOfWeek: ["Wednesday", "Thursday", "Friday"], opens: "09:00", closes: "17:00" },
      { "@type": "OpeningHoursSpecification", dayOfWeek: "Saturday", opens: "09:00", closes: "15:00" },
    ],
    sameAs: [...SITE.sameAs],
    founder: {
      "@type": "Physician",
      name: DOCTOR.name,
      jobTitle: DOCTOR.jobTitle,
      medicalSpecialty: [...DOCTOR.medicalSpecialty],
    },
    aggregateRating: {
      "@type": "AggregateRating",
      ratingValue: REVIEWS.ratingValue,
      reviewCount: String(REVIEWS.reviewCount),
    },
  };

  if (services?.length) {
    node.hasOfferCatalog = {
      "@type": "OfferCatalog",
      name: "Med Spa Services",
      itemListElement: services.map((s) => ({
        "@type": "Offer",
        itemOffered: {
          "@type": "Service",
          name: s.name,
          url: absoluteUrl(`/services/${s.slug}`),
        },
      })),
    };
  }

  return node;
}

export function webSiteJsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "@id": `${SITE.url}/#website`,
    name: SITE.name,
    url: SITE.url,
    publisher: { "@id": BUSINESS_ID },
    inLanguage: "en-US",
  };
}

export function physicianJsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": "Physician",
    name: DOCTOR.name,
    jobTitle: DOCTOR.jobTitle,
    worksFor: { "@type": "MedicalBusiness", "@id": BUSINESS_ID },
    medicalSpecialty: [...DOCTOR.medicalSpecialty],
    knowsAbout: [...DOCTOR.knowsAbout],
    image: absoluteUrl(DOCTOR.image),
    url: absoluteUrl("/about"),
    description: DOCTOR.description,
  };
}

export function medicalProcedureJsonLd(service: ServiceData) {
  return {
    "@context": "https://schema.org",
    "@type": "MedicalProcedure",
    name: service.h1,
    description: service.subtitle ?? service.whatParagraphs[0],
    url: absoluteUrl(`/services/${service.slug}`),
    howPerformed: `Performed under the personal supervision of ${DOCTOR.name} at ${SITE.name} in ${SITE.address.addressLocality}, ${SITE.address.addressRegion}.`,
    provider: { "@type": "MedicalBusiness", "@id": BUSINESS_ID },
  };
}

export function faqPageJsonLd(faqs: { q: string; a: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map((f) => ({
      "@type": "Question",
      name: f.q,
      acceptedAnswer: { "@type": "Answer", text: f.a },
    })),
  };
}

export type ArticleMeta = {
  headline: string;
  description: string;
  image: string;
  datePublished: string;
  dateModified: string;
  path: string;
  wordCount?: number;
  about?: string[];
};

export function articleJsonLd(post: ArticleMeta) {
  return {
    "@context": "https://schema.org",
    "@type": "MedicalScholarlyArticle",
    headline: post.headline,
    description: post.description,
    image: absoluteUrl(post.image),
    datePublished: post.datePublished,
    dateModified: post.dateModified,
    author: { "@type": "Physician", name: DOCTOR.name, url: absoluteUrl("/about") },
    publisher: { "@type": "MedicalBusiness", "@id": BUSINESS_ID },
    mainEntityOfPage: absoluteUrl(post.path),
    ...(post.wordCount ? { wordCount: post.wordCount } : {}),
    ...(post.about?.length
      ? { about: post.about.map((name) => ({ "@type": "MedicalCondition", name })) }
      : {}),
  };
}

export function breadcrumbJsonLd(items: { name: string; path: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: item.name,
      item: absoluteUrl(item.path),
    })),
  };
}

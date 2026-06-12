"use client";

import { ServiceBlogCard } from "@/components/ui/service-blog-card";
import { SectionHeading } from "@/components/SectionHeading";
import { PageHero } from "@/components/ui/page-hero";
import { FeatureImageSplit } from "@/components/ui/feature-image-split";

type ServiceItem = {
  title: string;
  subtitle?: string;
  description: string;
  tag: string;
  href: string;
  imageUrl?: string;
  consultRequired?: boolean;
};

const injectables: ServiceItem[] = [
  {
    title: "Expression Line Treatment",
    subtitle: "Botox, Letybo, Dysport",
    description: "Precision-placed injections that smooth expression lines and prevent new ones.",
    tag: "Injectable",
    href: "/services/neuromodulators",
    imageUrl: "/images/inject2.webp",
  },
  {
    title: "Volume Restoration",
    subtitle: "Dermal Fillers",
    description: "Lip, cheek, jawline, under-eye, temples, and folds. Used selectively, never as a default.",
    tag: "Filler",
    href: "/services/dermal-fillers",
  },
  {
    title: "Regenerative Therapy",
    subtitle: "PRP & PRF",
    description: "Your own blood-derived growth factors to rebuild collagen and restore skin.",
    tag: "Regenerative",
    href: "/services/prp-prf-therapy",
  },
];

const laserSkin: ServiceItem[] = [
  {
    title: "Long-Term Hair Reduction",
    subtitle: "Laser Hair Removal",
    description: "Long-term hair reduction on every skin type, including skin of color.",
    tag: "Laser",
    href: "/services/laser-hair-removal",
    imageUrl: "/images/lasermachine.webp",
  },
  {
    title: "Skin Tone Correction",
    subtitle: "Laser Skin Rejuvenation",
    description: "Sun damage, tone, and fine lines corrected with the PicoLO laser. No pain, no downtime protocols.",
    tag: "Laser",
    href: "/services/laser-skin-rejuvenation",
  },
  {
    title: "Spider Vein Clearance",
    subtitle: "Laser Vein Treatment",
    description: "Spider veins and small surface veins cleared with targeted laser energy. No needles, no compression stockings.",
    tag: "Laser",
    href: "/services/laser-vein-treatment",
  },
  {
    title: "Tattoo Removal",
    description: "PicoLO picosecond laser technology that removes any ink color.",
    tag: "Laser",
    href: "/services/laser-tattoo-removal",
    imageUrl: "/images/picolo.webp",
  },
  {
    title: "Non-Surgical Skin Tightening",
    subtitle: "RF Microneedling",
    description: "Deep collagen remodeling and real skin tightening in one treatment.",
    tag: "Skin",
    href: "/services/rf-microneedling",
  },
  {
    title: "Microneedling",
    description: "Trigger your skin\u2019s natural collagen response for smoother, firmer texture.",
    tag: "Skin",
    href: "/services/microneedling",
  },
  {
    title: "Snoring Reduction",
    subtitle: "NightLase",
    description: "Non-invasive laser treatment that reduces snoring and improves sleep.",
    tag: "Laser",
    href: "/services/nightlase",
  },
  {
    title: "Body Contouring & Skin Tightening",
    subtitle: "RF Body Contouring",
    description: "Tighten skin and reduce localized fat in targeted areas, no downtime.",
    tag: "Body",
    href: "/services/rf-body-contouring",
  },
  {
    title: "Medical-Grade Facial",
    subtitle: "Glacee Hydrodermabrasion",
    description: "Medical-grade cleanse, exfoliate, extract, and hydrate. Not a Hydrafacial.",
    tag: "Facial",
    href: "/services/glacee-hydrodermabrasion",
  },
];

const wellness: ServiceItem[] = [
  {
    title: "IV Therapy",
    description: "Targeted vitamins and hydration delivered directly into your bloodstream.",
    tag: "IV Drip",
    href: "/services/iv-therapy",
    imageUrl: "/images/IVService.webp",
  },
  {
    title: "Medical Weight Management",
    subtitle: "GLP-1 Program",
    description: "Physician-supervised GLP-1 program with body composition tracking, not just the scale.",
    tag: "Weight Loss",
    href: "/services/medical-weight-loss",
  },
  {
    title: "Hormone Therapy",
    subtitle: "Bioidentical Hormone Optimization",
    description: "Bioidentical hormone therapy guided by comprehensive labs and follow-up.",
    tag: "Wellness",
    href: "/services/hormone-optimization",
    consultRequired: true,
  },
  {
    title: "Pelvic Floor Restoration",
    subtitle: "Pelvic Floor Wellness",
    description: "Non-invasive electromagnetic treatment that restores pelvic floor strength.",
    tag: "Wellness",
    href: "/services/pelvic-floor-wellness",
  },
  {
    title: "Physician-Guided Supplementation",
    description: "Targeted, physician-guided supplementation protocols for recovery, sleep, cognition, and body composition.",
    tag: "Wellness",
    href: "/services/wellness-supplementation",
  },
];

const sections = [
  {
    id: "laser",
    title: "Smooth & Renew",
    intro:
      "Laser and energy-based treatments are only as good as the hands choosing the settings. Every device here is selected for your specific skin type and concern — safe across all Fitzpatrick types, including skin of color — and calibrated by a physician who understands the tissue underneath, not just the surface.",
    bg: "bg-cream",
    cards: laserSkin,
  },
  {
    id: "injectables",
    title: "Soften & Lift",
    intro:
      "Injectables are where restraint matters most. Dr. Robledo’s surgical training means conservative dosing, anatomic precision, and a willingness to say “you don’t need that yet.” The goal is a face that still moves like yours — softened, never frozen or overfilled.",
    bg: "bg-linen",
    cards: injectables,
  },
  {
    id: "wellness",
    title: "Strengthen & Rebalance",
    intro:
      "Looking well starts with being well. This category treats the systems behind how you feel and how you age — hormones, metabolism, recovery, and nutrition — all physician-supervised and guided by your labs, never a one-size protocol.",
    bg: "bg-cream",
    cards: wellness,
  },
];

export default function ServicesPage() {
  return (
    <>
      {/* Hero */}
      <PageHero
        label="Services"
        title="Treatments built around your goals."
        subtitle="Physician-led from consultation to follow-up."
        imageUrl="/images/spaceDR.webp"
        size="medium"
        overlayOpacity={55}
      />

      {/* Intro — positioning + how the catalog is organized */}
      <section className="bg-linen">
        <div className="mx-auto max-w-[48rem] px-6 py-16 md:py-20">
          <p className="label mb-4">Surgeon-led care</p>
          <h2 className="font-serif text-section font-normal text-warm-dark mb-6">
            Practiced like surgery, never sold like retail.
          </h2>
          <div className="font-sans text-body text-warm-dark/75 leading-relaxed space-y-5">
            <p>
              Every treatment at Rejuvenate &amp; Refine begins with the same
              premise: aesthetic medicine should be practiced with surgical
              standards. Dr. Rosemarie Robledo, a double board-certified trauma
              surgeon, personally oversees every plan — so the question is never
              what we can sell you, but what will actually work for your skin,
              your body, and your goals.
            </p>
            <p>
              Our services are organized around three outcomes.{" "}
              <strong className="font-medium text-warm-dark">
                Smooth &amp; Renew
              </strong>{" "}
              covers the laser and skin treatments that correct tone, texture,
              and surface concerns.{" "}
              <strong className="font-medium text-warm-dark">
                Soften &amp; Lift
              </strong>{" "}
              is our injectable and regenerative work — neuromodulators, fillers,
              and PRP/PRF — placed with surgical restraint.{" "}
              <strong className="font-medium text-warm-dark">
                Strengthen &amp; Rebalance
              </strong>{" "}
              addresses what happens beneath the surface: hormones, weight, IV
              therapy, and wellness.
            </p>
            <p>
              We care for patients across North Texas — Prosper, Celina, Frisco,
              McKinney, Aubrey, and the surrounding Collin County communities.
              Wherever you start, you start with a consultation, not a sales
              pitch.
            </p>
          </div>
        </div>
      </section>

      {/* Aescape spotlight — flagship, above the standard categories */}
      <section className="bg-cream">
        <FeatureImageSplit
          eyebrow="Now in Prosper · A first for North Texas"
          title="Recovery massage, your way, every time."
          description="Relax and let tension melt away at exactly the pressure you love, for 15 minutes or a full hour. No scheduling stress, no waiting. Just book, unwind, and leave feeling looser and recharged."
          imageSrc="/images/20231212_Maku_Aescape_1613_R3_full_ShopifyOptimized.webp"
          imageAlt="Recovery massage with Aescape at Rejuvenate & Refine"
          buttonPrimary={{ label: "Call to book", href: "tel:+14693970434" }}
          buttonSecondary={{ label: "Learn more", href: "/services/aescape" }}
        />
      </section>

      {sections.map((section) => {
        const [featured, ...rest] = section.cards;
        return (
          <section key={section.id} id={section.id} className={section.bg}>
            <div className="mx-auto max-w-[75rem] px-6 py-16 md:py-20">
              <SectionHeading title={section.title} centered={false} />

              <p className="mt-6 max-w-3xl font-sans text-body text-warm-dark/70 leading-relaxed">
                {section.intro}
              </p>

              {/* Featured card */}
              <div className="mt-10 mb-8">
                <ServiceBlogCard
                  variant="featured"
                  tag={featured.tag}
                  title={featured.title}
                  subtitle={featured.subtitle}
                  description={featured.description}
                  imageUrl={featured.imageUrl}
                  href={featured.href}
                  consultRequired={featured.consultRequired}
                />
              </div>

              {/* Grid of remaining cards */}
              {rest.length > 0 && (
                <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
                  {rest.map((card) => (
                    <ServiceBlogCard
                      key={card.title}
                      tag={card.tag}
                      title={card.title}
                      subtitle={card.subtitle}
                      description={card.description}
                      href={card.href}
                      consultRequired={card.consultRequired}
                    />
                  ))}
                </div>
              )}
            </div>
          </section>
        );
      })}

      {/* Included with Every Plan */}
      <section className="bg-cream">
        <div className="mx-auto max-w-[75rem] px-6 py-20 md:py-16">
          <SectionHeading title="Included with Every Plan" centered={false} />
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-10">
            <div className="bg-linen rounded-md p-8">
              <h3 className="font-serif text-lg font-medium text-warm-dark mb-4">
                AI Facial & Body Analysis
              </h3>
              <p className="font-sans text-sm text-warm-dark/70 leading-relaxed">
                Technology-guided skin and body mapping included in every consultation.
              </p>
            </div>
            <div className="bg-linen rounded-md p-8">
              <h3 className="font-serif text-lg font-medium text-warm-dark mb-4">
                Preliminary Skin Cancer Screening
              </h3>
              <p className="font-sans text-sm text-warm-dark/70 leading-relaxed">
                A physician&apos;s visual screening included at consultation, at no cost.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Not sure where to start? — catches the "med spa consultation Prosper" long-tail */}
      <section className="bg-linen">
        <div className="mx-auto max-w-[48rem] px-6 py-16 md:py-20 text-center">
          <h2 className="font-serif text-section font-normal text-warm-dark mb-5">
            Not sure where to start?
          </h2>
          <p className="font-sans text-body text-warm-dark/75 leading-relaxed mb-8">
            You don’t have to diagnose yourself. Every patient begins with a
            comprehensive consultation in Prosper, where Dr. Robledo evaluates
            your skin and goals as a whole and builds a plan around what will
            actually make a difference. The consultation fee is credited toward
            your treatment.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <button
              type="button"
              onClick={() => window.blvd?.openBookingWidget()}
              className="inline-flex items-center justify-center rounded-full bg-brass px-7 py-3 font-sans text-sm font-medium tracking-wider uppercase text-cream hover:bg-brass-dark transition-colors"
            >
              Book a Consultation
            </button>
            <a
              href="tel:+14693970434"
              className="inline-flex items-center justify-center rounded-full border border-warm-dark/25 px-7 py-3 font-sans text-sm font-medium tracking-wider uppercase text-warm-dark hover:bg-warm-dark/5 transition-colors"
            >
              Call (469) 397-0434
            </a>
          </div>
        </div>
      </section>

      {/* Booking CTA */}
      <div className="bg-linen pt-16 md:pt-20">
        <FeatureImageSplit
          title="The best version of you is closer than you think."
          description="Start with a comprehensive consultation. The fee is credited toward your treatment, and Dr. Robledo will build a plan around your goals, your timeline, and nothing else."
          imageSrc="/images/space2.webp"
          imageAlt="Rejuvenate and Refine clinic interior"
          buttonPrimary={{
            label: "Book Your Visit",
            href: "#book-now",
          }}
          buttonSecondary={{
            label: "Call us",
            href: "tel:+14693970434",
          }}
        />
      </div>
    </>
  );
}

import type { Metadata } from "next";
import { PageHero } from "@/components/ui/page-hero";
import { FeatureImageSplit } from "@/components/ui/feature-image-split";
import { MapPin, Phone, Mail, Clock } from "lucide-react";
import { JsonLd } from "@/components/JsonLd";
import { buildMetadata, breadcrumbJsonLd } from "@/lib/seo";

export const metadata: Metadata = buildMetadata({
  title: "Contact Rejuvenate & Refine | Med Spa Prosper TX",
  description:
    "Contact Rejuvenate & Refine in Prosper, TX. Call (469) 397-0434, get directions, or book a consultation with Dr. Robledo.",
  path: "/contact",
});

export default function ContactPage() {
  return (
    <>
      <JsonLd
        data={breadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "Contact", path: "/contact" },
        ])}
      />
      <PageHero
        label="Contact"
        title="Come see us."
        subtitle="Consultation, questions, or just hello."
        imageUrl="/images/space2.webp"
        size="compact"
        overlayOpacity={55}
      />

      <section className="bg-cream">
        <div className="mx-auto max-w-[75rem] px-6 py-16 md:py-20">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-12">
            {/* Contact info */}
            <div>
              <p className="label mb-3">Contact</p>
              <h2 className="font-serif text-section font-normal text-warm-dark mb-8">
                Rejuvenate & Refine
              </h2>

              <div className="space-y-6">
                <div className="flex items-start gap-4">
                  <MapPin className="w-5 h-5 text-brass mt-0.5 shrink-0" />
                  <div>
                    <p className="font-sans text-sm font-medium text-warm-dark mb-1">Address</p>
                    <p className="font-sans text-sm text-warm-dark/70 leading-relaxed">
                      2120 Prairie Drive, Suite 402<br />
                      Prosper, TX 75078
                    </p>
                    <a
                      href="https://maps.google.com/?q=2120+Prairie+Dr+Suite+402+Prosper+TX+75078"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-sans text-sm font-medium text-brass-label hover:text-brass-dark transition-colors mt-1 inline-block"
                    >
                      Get Directions &rarr;
                    </a>
                  </div>
                </div>

                <div className="flex items-start gap-4">
                  <Phone className="w-5 h-5 text-brass mt-0.5 shrink-0" />
                  <div>
                    <p className="font-sans text-sm font-medium text-warm-dark mb-1">Phone</p>
                    <a
                      href="tel:+14693970434"
                      className="font-sans text-sm text-warm-dark/70 hover:text-brass-label transition-colors"
                    >
                      (469) 397-0434
                    </a>
                  </div>
                </div>

                <div className="flex items-start gap-4">
                  <Mail className="w-5 h-5 text-brass mt-0.5 shrink-0" />
                  <div>
                    <p className="font-sans text-sm font-medium text-warm-dark mb-1">Email</p>
                    <a
                      href="mailto:info@rejuvenateandrefine.com"
                      className="font-sans text-sm text-warm-dark/70 hover:text-brass-label transition-colors"
                    >
                      info@rejuvenateandrefine.com
                    </a>
                  </div>
                </div>

                <div className="flex items-start gap-4">
                  <Clock className="w-5 h-5 text-brass mt-0.5 shrink-0" />
                  <div>
                    <p className="font-sans text-sm font-medium text-warm-dark mb-1">Hours</p>
                    <ul className="font-sans text-sm text-warm-dark/70 leading-relaxed space-y-1">
                      <li>Monday, Tuesday: By Appointment</li>
                      <li>Wednesday to Friday: 9:00 AM to 5:00 PM</li>
                      <li>Saturday: 9:00 AM to 3:00 PM</li>
                      <li>Sunday: Closed</li>
                    </ul>
                  </div>
                </div>
              </div>
            </div>

            {/* Map */}
            <div className="rounded-md overflow-hidden bg-linen aspect-[4/3] md:aspect-auto md:min-h-[25rem]">
              <iframe
                title="Rejuvenate and Refine location"
                src="https://www.google.com/maps?q=2120+Prairie+Dr+Suite+402+Prosper+TX+75078&output=embed"
                className="w-full h-full border-0"
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
                allowFullScreen
              />
            </div>
          </div>
        </div>
      </section>

      {/* What to expect + directions */}
      <section className="bg-linen">
        <div className="mx-auto max-w-[75rem] px-6 py-16 md:py-20">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-12">
            <div>
              <p className="label mb-3">Your first visit</p>
              <h2 className="font-serif text-section font-normal text-warm-dark mb-6">
                What to expect
              </h2>
              <div className="space-y-4 font-sans text-base text-warm-dark/70 leading-relaxed">
                <p>
                  Every new patient begins with a comprehensive consultation —
                  not a sales pitch. Dr. Robledo reviews your goals, evaluates
                  your skin and concerns as a whole, and builds a plan around
                  what will actually make a difference. The consultation fee is
                  credited toward your treatment when you move forward.
                </p>
                <p>
                  We&apos;re in Suite 402, with easy, free parking right outside
                  the entrance. Come as you are — if you can, arrive with clean
                  skin and no makeup so we can assess clearly. Bring a list of
                  any medications or past treatments, and any questions you want
                  answered. You&apos;ll never feel rushed.
                </p>
              </div>
            </div>
            <div>
              <p className="label mb-3">Getting here</p>
              <h2 className="font-serif text-section font-normal text-warm-dark mb-6">
                Directions
              </h2>
              <div className="space-y-4 font-sans text-base text-warm-dark/70 leading-relaxed">
                <p>
                  <strong className="font-medium text-warm-dark">
                    From Frisco:
                  </strong>{" "}
                  Head north on the Dallas North Tollway or Preston Road — we&apos;re
                  about 15 minutes north in Prosper.
                </p>
                <p>
                  <strong className="font-medium text-warm-dark">
                    From McKinney:
                  </strong>{" "}
                  Take US-380 west toward Prosper, roughly a 20-minute drive.
                </p>
                <p>
                  <strong className="font-medium text-warm-dark">
                    From Celina:
                  </strong>{" "}
                  Head south on Preston Road — we&apos;re only about 10 minutes
                  away.
                </p>
                <p>
                  Also serving Aubrey, Windsong Ranch, Light Farms, and the
                  surrounding Collin County communities.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Booking CTA */}
      <div id="book-now" className="bg-linen pt-16 md:pt-20">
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

"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Check } from "lucide-react";
import { PageHero } from "@/components/ui/page-hero";
import { SectionHeading } from "@/components/SectionHeading";
import { Button } from "@/components/ui/button";
import { FAQAccordion } from "@/components/ui/faq-accordion";
import { useLenis } from "@/components/SmoothScroll";
import { SITE } from "@/lib/seo";
import { getAttribution } from "@/lib/attribution";
import { trackLeadConversion } from "@/lib/lead-tracking";
import { MEMBERSHIP_FAQS } from "./membership-data";

/* ---------------------------------------------------------------------------
 * Membership content. Single source of truth for tiers, perks, steps, and
 * FAQ — mirrors the standalone reference build's data.js. Edit prices/perks
 * here.
 * ------------------------------------------------------------------------- */

type Tier = {
  id: "rejuvenate" | "refine";
  tier: string;
  name: string;
  price: number;
  joinFee: number;
  featured: boolean;
  perks: string[];
  /** The value used to pre-select the join-form <select>. */
  option: string;
};

const TIERS: Tier[] = [
  {
    id: "rejuvenate",
    tier: "Tier 1",
    name: "The Rejuvenate",
    price: 125,
    joinFee: 100,
    featured: false,
    option: "The Rejuvenate ($125)",
    perks: [
      "20% off all skincare products",
      "5% off individual services",
      "$1.50 off per unit of neurotoxin (TOX)",
      "1 complimentary Mini Peel each quarter (expires end of quarter, cannot be banked)",
    ],
  },
  {
    id: "refine",
    tier: "Tier 2",
    name: "The Refine",
    price: 275,
    joinFee: 250,
    featured: true,
    option: "The Refine ($275)",
    perks: [
      "20% off all skincare products",
      "10% off individual services",
      "$3.00 off per unit of neurotoxin (TOX)",
      "1 complimentary Mini Peel every month (expires end of month, cannot be banked)",
      "Welcome treatment at sign-up: 1 Photofacial ($500 value) or $400 credit toward Sylfirm X RF Microneedling",
      "Wallet credits may be applied toward interest-free package payment plans",
    ],
  },
];

const STEPS = [
  {
    no: "01",
    title: "Join",
    text: "Pay your one-time join fee. Your first month loads instantly into your wallet.",
  },
  {
    no: "02",
    title: "Bank",
    text: "Credits accumulate every month. Unused balance rolls over and never expires.",
  },
  {
    no: "03",
    title: "Spend",
    text: "Redeem your wallet credits on any service or product, anytime. Refine members can also apply credits toward interest-free package plans.",
  },
];

const money = (n: number) => "$" + n.toLocaleString();

/* ----------------------------- Tier cards ------------------------------- */

function TierCard({
  tier,
  onChoose,
}: {
  tier: Tier;
  onChoose: (option: string) => void;
}) {
  return (
    <article
      className={`relative flex flex-col rounded-2xl border bg-cream p-8 text-center shadow-md transition-[transform,box-shadow] duration-300 ease-out hover:-translate-y-1.5 sm:p-10 ${
        tier.featured
          ? "border-sage/70 bg-gradient-to-b from-cream to-linen/40 shadow-[0_1.25rem_3.125rem_rgba(168,184,154,0.26)] hover:shadow-[0_1.75rem_3.75rem_rgba(168,184,154,0.34)]"
          : "border-border hover:shadow-lg"
      }`}
    >
      {tier.featured && (
        <div className="absolute -top-3 left-1/2 -translate-x-1/2 rounded-full bg-sage px-4 py-1 font-sans text-eyebrow font-medium uppercase tracking-widest text-cream shadow-[0_0.375rem_0.875rem_rgba(168,184,154,0.4)]">
          Most Popular
        </div>
      )}
      <p className="font-sans text-eyebrow font-medium uppercase tracking-widest text-terracotta">
        {tier.tier}
      </p>
      <h3 className="mt-1.5 font-serif text-2xl font-normal text-warm-dark">
        {tier.name}
      </h3>
      <p className="mt-4 font-serif text-5xl font-medium leading-none text-brass">
        {money(tier.price)}
        <span className="font-sans text-base font-light text-warm-dark/55">
          /mo
        </span>
      </p>
      <p className="mt-1.5 font-sans text-sm text-warm-dark/55">
        + {money(tier.joinFee)} one-time join fee
      </p>
      <p className="mt-5 rounded-lg bg-warm-linen px-4 py-3 font-sans text-sm text-warm-dark/85">
        <b className="font-serif text-base font-medium text-warm-dark">
          {money(tier.price)}
        </b>{" "}
        banks into your wallet monthly
      </p>
      <div
        className="my-6 h-px w-full bg-gradient-to-r from-transparent via-border-strong to-transparent"
        aria-hidden="true"
      />
      <ul className="flex flex-1 flex-col gap-3 text-left">
        {tier.perks.map((perk) => (
          <li
            key={perk}
            className="flex gap-3 font-sans text-sm leading-relaxed text-warm-dark/80"
          >
            <Check
              className="mt-0.5 size-4 shrink-0 text-sage"
              aria-hidden="true"
            />
            <span>{perk}</span>
          </li>
        ))}
      </ul>
      <Button
        size="xl"
        variant={tier.featured ? "default" : "outline"}
        className={`mt-8 w-full ${
          tier.featured
            ? "border-terracotta bg-terracotta text-cream hover:bg-coral active:bg-coral"
            : "border-terracotta/40 bg-transparent text-terracotta hover:bg-terracotta hover:text-cream active:bg-terracotta active:text-cream"
        }`}
        onClick={() => onChoose(tier.option)}
      >
        Become a Member
      </Button>
    </article>
  );
}

/* ----------------------------- Calculator ------------------------------- */

function Calculator() {
  const [tierIndex, setTierIndex] = useState(0);
  const [months, setMonths] = useState(12);
  const [display, setDisplay] = useState(0);

  const total = TIERS[tierIndex].price * months;

  // Keep a ref of the currently-displayed figure so the count-up can start from
  // wherever it left off without re-running the effect on every frame.
  const displayRef = useRef(0);
  useEffect(() => {
    displayRef.current = display;
  }, [display]);

  useEffect(() => {
    const reduce = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    const from = displayRef.current;
    const start = performance.now();
    // Reduced motion snaps to the final figure on the first frame (dur 0).
    const dur = reduce ? 0 : 500;
    let raf = 0;
    const tick = (t: number) => {
      const p = dur === 0 ? 1 : Math.min(1, (t - start) / dur);
      const eased = 1 - Math.pow(1 - p, 3);
      setDisplay(Math.round(from + (total - from) * eased));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [total]);

  return (
    <div className="mx-auto max-w-2xl rounded-2xl border border-border bg-cream p-8 text-center shadow-md sm:p-12">
      <div
        className="mx-auto mb-7 inline-flex rounded-full border border-border-strong p-1"
        role="tablist"
        aria-label="Choose a membership tier"
      >
        {TIERS.map((t, i) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={i === tierIndex}
            onClick={() => setTierIndex(i)}
            className={`rounded-full px-5 py-1.5 font-sans text-sm transition-colors ${
              i === tierIndex
                ? "bg-terracotta text-cream"
                : "text-warm-dark/70 hover:text-warm-dark"
            }`}
          >
            {t.name.replace("The ", "")}
          </button>
        ))}
      </div>

      <div className="mb-2 font-sans text-sm text-warm-dark/70">
        After <b className="font-medium text-warm-dark">{months} months</b>
      </div>
      <input
        type="range"
        min={1}
        max={12}
        value={months}
        onChange={(e) => setMonths(Number(e.target.value))}
        aria-label="Number of months"
        className="mx-auto block w-full max-w-sm accent-terracotta"
      />

      <div className="mt-7 font-serif text-6xl font-normal text-warm-dark">
        ${display.toLocaleString()}
      </div>
      <p className="mt-2 font-sans text-sm text-warm-dark/60">
        banked in your wallet, ready to spend
      </p>
    </div>
  );
}

/* ------------------------------ Join form ------------------------------- */

function JoinForm({
  interestedTier,
  setInterestedTier,
}: {
  interestedTier: string;
  setInterestedTier: (v: string) => void;
}) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [consentTransactional, setConsentTransactional] = useState(false);
  const [consentMarketing, setConsentMarketing] = useState(false);
  const [err, setErr] = useState("");
  const [sending, setSending] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) {
      setErr("Please add your name.");
      return;
    }
    if (!phone.trim()) {
      setErr("Please add a phone number so we can reach you.");
      return;
    }
    if (!consentTransactional) {
      setErr("Please agree to appointment texts so we can reach you.");
      return;
    }
    setErr("");
    setSending(true);
    try {
      const res = await fetch("/api/lead", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          channel: "membership",
          firstName: name,
          email,
          phone,
          interest: interestedTier,
          consentTransactional,
          consentMarketing,
          attribution: getAttribution(),
        }),
      });
      if (!res.ok) throw new Error("submit failed");
      trackLeadConversion("membership");
      setSubmitted(true);
    } catch {
      setErr("Something went wrong. Please call or text us instead.");
      setSending(false);
    }
  }

  const inputClass =
    "w-full rounded-lg border border-border-strong bg-cream px-4 py-2.5 font-sans text-base text-warm-dark outline-none transition-[border-color,box-shadow] focus-visible:border-terracotta focus-visible:ring-2 focus-visible:ring-terracotta/25";

  return (
    <div className="mx-auto max-w-xl rounded-2xl border border-border bg-cream p-8 shadow-md sm:p-10">
      {submitted ? (
        <div className="py-6 text-center">
          <div className="mx-auto mb-5 flex size-14 items-center justify-center rounded-full border border-sage text-forest">
            <Check className="size-7" aria-hidden="true" />
          </div>
          <h3 className="font-serif text-2xl font-normal text-warm-dark">
            Thank you
          </h3>
          <p className="mt-2 font-sans text-base text-warm-dark/70">
            We received your details and will reach out shortly to get you
            started.
          </p>
        </div>
      ) : (
        <>
          <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="m-name"
                className="font-sans text-xs font-medium uppercase tracking-wider text-warm-dark/60"
              >
                Full name
              </label>
              <input
                id="m-name"
                autoComplete="name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className={inputClass}
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="m-email"
                className="font-sans text-xs font-medium uppercase tracking-wider text-warm-dark/60"
              >
                Email
              </label>
              <input
                id="m-email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className={inputClass}
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="m-phone"
                className="font-sans text-xs font-medium uppercase tracking-wider text-warm-dark/60"
              >
                Phone
              </label>
              <input
                id="m-phone"
                type="tel"
                autoComplete="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className={inputClass}
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="m-tier"
                className="font-sans text-xs font-medium uppercase tracking-wider text-warm-dark/60"
              >
                I am interested in
              </label>
              <select
                id="m-tier"
                value={interestedTier}
                onChange={(e) => setInterestedTier(e.target.value)}
                className={inputClass}
              >
                <option value="The Rejuvenate ($125)">
                  The Rejuvenate ($125)
                </option>
                <option value="The Refine ($275)">The Refine ($275)</option>
                <option value="Not sure yet">Not sure yet</option>
              </select>
            </div>
            <label className="flex items-start gap-3 font-sans text-xs leading-snug text-warm-dark/70">
              <input
                type="checkbox"
                checked={consentTransactional}
                onChange={(e) => setConsentTransactional(e.target.checked)}
                required
                className="mt-0.5 size-4 shrink-0 cursor-pointer accent-terracotta"
              />
              <span>
                I consent to receive non-marketing text messages from
                Rejuvenate &amp; Refine about appointment reminders, follow
                ups, confirmations, etc. Message frequency varies. Message and
                data rates may apply. Reply STOP to opt out.
              </span>
            </label>
            <label className="flex items-start gap-3 font-sans text-xs leading-snug text-warm-dark/70">
              <input
                type="checkbox"
                checked={consentMarketing}
                onChange={(e) => setConsentMarketing(e.target.checked)}
                className="mt-0.5 size-4 shrink-0 cursor-pointer accent-terracotta"
              />
              <span>
                I consent to receive marketing text messages from Rejuvenate
                &amp; Refine at the number provided. Message frequency varies.
                Message and data rates may apply. Reply STOP to opt out.
              </span>
            </label>
            {err && (
              <p className="font-sans text-sm text-error" role="alert">
                {err}
              </p>
            )}
            <Button
              type="submit"
              size="xl"
              loading={sending}
              className="mt-1 w-full border-terracotta bg-terracotta text-cream hover:bg-coral active:bg-coral"
            >
              Send and get started
            </Button>
          </form>
          <div className="my-5 flex items-center gap-4 font-sans text-sm text-warm-dark/50">
            <span className="h-px flex-1 bg-border" />
            or
            <span className="h-px flex-1 bg-border" />
          </div>
          <Button
            asChild
            variant="outline"
            size="xl"
            className="w-full"
          >
            <a href={`sms:${SITE.telephone.e164}`}>Call or text to join</a>
          </Button>
        </>
      )}
    </div>
  );
}

/* --------------------------- Page composition --------------------------- */

export default function MembershipContent() {
  const lenis = useLenis();
  // Lifted so a tier card's "Become a Member" can pre-select it in the form.
  const [interestedTier, setInterestedTier] = useState("The Rejuvenate ($125)");

  const chooseTier = useCallback(
    (option: string) => {
      setInterestedTier(option);
      const el = document.getElementById("join");
      if (lenis && el) {
        lenis.scrollTo(el, { offset: -80 });
      } else {
        el?.scrollIntoView({ behavior: "smooth" });
      }
    },
    [lenis],
  );

  return (
    <>
      <PageHero
        size="medium"
        label="Med Spa Memberships · Prosper, TX"
        title="Membership"
        subtitle="Your membership banks 1:1 into a personal wallet each month, yours to spend on any service, with member pricing on top."
        imageUrl="/images/space2.webp"
        imagePosition="center 60%"
      />

      <div className="relative bg-cream">
        {/* Soft warm ambient bloom — one continuous wash instead of hard
            section color bands; the cards provide the separation. */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 -z-10"
          style={{
            background:
              "radial-gradient(60% 32% at 50% 0%, rgba(201,125,78,0.07), transparent 62%)," +
              "radial-gradient(42% 30% at 8% 22%, rgba(176,141,87,0.05), transparent 60%)," +
              "radial-gradient(46% 34% at 94% 80%, rgba(232,146,124,0.055), transparent 60%)",
          }}
        />

      {/* Tiers */}
      <section
        id="tiers"
        aria-label="Membership tiers"
        className="py-16 md:py-24"      >
        <div className="mx-auto max-w-6xl px-6">
          <SectionHeading
            ornament
            accent="terracotta"
            label="Two ways to belong"
            title="Choose your membership"
          />
          <div className="mt-12 grid gap-6 md:grid-cols-2 md:gap-8">
            {TIERS.map((tier) => (
              <TierCard key={tier.id} tier={tier} onChoose={chooseTier} />
            ))}
          </div>
        </div>
      </section>

      {/* Calculator */}
      <section
        aria-label="Credit calculator"
        className="py-16 md:py-24"      >
        <div className="mx-auto max-w-6xl px-6">
          <SectionHeading
            accent="terracotta"
            label="Your wallet, visualized"
            title="See your wallet grow"
            subtitle="Credits never expire while you are a member."
          />
          <div className="mt-12">
            <Calculator />
          </div>
        </div>
      </section>

      {/* Steps */}
      <section
        aria-label="How your wallet works"
        className="py-16 md:py-24"      >
        <div className="mx-auto max-w-6xl px-6">
          <SectionHeading
            ornament
            accent="terracotta"
            label="Simple by design"
            title="How your wallet works"
          />
          <div className="mt-12 grid gap-6 md:grid-cols-3">
            {STEPS.map((step) => (
              <div
                key={step.no}
                className="rounded-2xl border border-border bg-cream p-7 shadow-sm transition-[transform,box-shadow] duration-300 ease-out hover:-translate-y-1 hover:shadow-md"
              >
                <div className="font-serif text-4xl font-medium leading-none text-terracotta/90">
                  {step.no}
                </div>
                <h3 className="mt-3 font-serif text-2xl font-normal text-warm-dark">
                  {step.title}
                </h3>
                <p className="mt-2 font-sans text-base leading-relaxed text-warm-dark/70">
                  {step.text}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Upgrade path */}
      <section
        aria-label="Upgrade path"
        className="py-16 md:py-24"      >
        <div className="mx-auto max-w-3xl px-6">
          <div className="rounded-2xl border border-brass/25 bg-gradient-to-b from-warm-linen to-warm-linen/60 p-10 text-center shadow-sm sm:p-12">
            <p className="font-sans text-eyebrow font-medium uppercase tracking-widest text-forest">
              Flexible
            </p>
            <p className="mt-3 inline-flex items-center gap-3 font-serif text-xl italic text-forest">
              Rejuvenate
              <span className="h-px w-6 bg-forest/40" aria-hidden="true" />
              Refine
            </p>
            <h2 className="mt-2 font-serif text-section font-normal text-warm-dark">
              Grow into your glow
            </h2>
            <p className="mx-auto mt-4 max-w-[50ch] font-sans text-base leading-relaxed text-warm-dark/70">
              Upgrade any time during your 12-month term. We collect the $150
              join-fee difference, your monthly adjusts at the next billing
              cycle, and all Refine perks (your welcome treatment and
              package-plan access) activate immediately. Your original term end
              date stays the same.
            </p>
          </div>
        </div>
      </section>

      {/* Join form */}
      <section
        id="join"
        aria-label="Become a member"
        className="py-16 md:py-24"      >
        <div className="mx-auto max-w-6xl px-6">
          <SectionHeading
            accent="terracotta"
            label="Join us"
            title="Become a member"
            subtitle="Tell us a little about you and we will reach out to get you started."
          />
          <div className="mt-12">
            <JoinForm
              interestedTier={interestedTier}
              setInterestedTier={setInterestedTier}
            />
          </div>
        </div>
      </section>

      {/* FAQ — FAQAccordion renders its own heading + section wrapper */}
      <FAQAccordion faqs={[...MEMBERSHIP_FAQS]} />

      {/* Fine print */}
      <section aria-label="Membership terms" className="pb-16 md:pb-24">
        <div className="mx-auto max-w-2xl px-6">
          <p className="font-sans text-xs leading-relaxed text-warm-dark/50">
            Memberships require a minimum 12-month commitment. Wallet credits are
            non-transferable and remain active while membership is in good
            standing. Complimentary Mini Peels must be used within their
            applicable period and cannot be banked or rolled over. Treatment
            suitability remains at provider discretion.
          </p>
        </div>
      </section>
      </div>
    </>
  );
}

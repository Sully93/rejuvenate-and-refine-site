"use client";

import { useEffect, useRef, useState } from "react";
import Script from "next/script";
import { X } from "lucide-react";
import { getAttribution } from "@/lib/attribution";
import { trackLeadConversion } from "@/lib/lead-tracking";
import { HERO_REMOUNT_EVENT } from "@/lib/hero-remount";

type RecaptchaRenderOptions = {
  sitekey: string;
  callback: (token: string) => void;
  "expired-callback"?: () => void;
  "error-callback"?: () => void;
  theme?: "light" | "dark";
  size?: "normal" | "compact";
};

declare global {
  interface Window {
    grecaptcha?: {
      ready: (cb: () => void) => void;
      render: (
        container: HTMLElement,
        options: RecaptchaRenderOptions,
      ) => number;
      reset: (widgetId?: number) => void;
      getResponse: (widgetId?: number) => string;
    };
  }
}

// NEXT_PUBLIC_RECAPTCHA_SITE_KEY is inlined at build time. A missing key in
// production used to silently fall back to Google's public test key — which
// always validates, turning reCAPTCHA into a no-op and letting all spam
// through. Fail loudly at build time instead so a misconfigured deploy is
// visible. In dev we tolerate an empty value (the widget simply won't load).
if (
  !process.env.NEXT_PUBLIC_RECAPTCHA_SITE_KEY &&
  process.env.NODE_ENV === "production"
) {
  throw new Error(
    "NEXT_PUBLIC_RECAPTCHA_SITE_KEY must be set in the build environment for production builds.",
  );
}
const RECAPTCHA_SITE_KEY = process.env.NEXT_PUBLIC_RECAPTCHA_SITE_KEY ?? "";

/**
 * GiftCardPopup: $50-off new-patient offer modal for Rejuvenate & Refine.
 *
 * Three steps inside the same modal shell:
 *   step "offer"   — $50 off marketing face with "Claim Here" CTA. Cream card.
 *   step "form"    — espresso-on-cream lead capture: name, phone, email,
 *                    transactional + marketing consents, reCAPTCHA, CTA.
 *   step "success" — cream confirmation card shown after a successful submit.
 *
 * Layouts:
 *  - Desktop (md+): photo on the right, content on the left.
 *  - Mobile: photo as a banner on top, content below.
 *
 * Behavior:
 *  - Appears 5 seconds after the component first mounts (i.e. on any full
 *    page load: hard refresh, new tab, or direct URL entry). Does NOT
 *    re-appear on client-side route changes within the same session — the
 *    component lives in layout.tsx and stays mounted as the user navigates,
 *    so the 5-second timer only fires once per session. Dismissing it
 *    keeps it dismissed until the next refresh.
 *  - Only the X button (and form submit / "No, thank you") dismisses.
 *    Backdrop click and Escape are intentionally inert.
 *  - Form submit POSTs to /api/lead, which verifies the reCAPTCHA token with
 *    Google's siteverify endpoint (using RECAPTCHA_SECRET_KEY) before
 *    accepting the lead. Accepted leads are emailed through Resend.
 *  - reCAPTCHA v2 ("I'm not a robot") is rendered via the official Google
 *    widget. Site key comes from NEXT_PUBLIC_RECAPTCHA_SITE_KEY in env.
 *
 * Brand:
 *  - Cream (#FDFBF7), Espresso (#3D3530), Gold (#B08D57), Blush (#F0E6D8).
 *  - Cormorant Garamond for editorial display; Jost for body copy.
 *  - No em or en dashes in copy.
 *
 * Assets:
 *  - /images/spaceDR.webp (right-side photo — Dr. Robledo consultation).
 */

const DELAY_MS = 5000;

type Step = "offer" | "form" | "success";

type FormState = {
  firstName: string;
  lastName: string;
  phone: string;
  email: string;
  consentTransactional: boolean;
  consentMarketing: boolean;
};

const initialForm: FormState = {
  firstName: "",
  lastName: "",
  phone: "",
  email: "",
  consentTransactional: false,
  consentMarketing: false,
};

export default function GiftCardPopup() {
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState<Step>("offer");
  const [form, setForm] = useState<FormState>(initialForm);
  const [captchaToken, setCaptchaToken] = useState<string | null>(null);
  const [recaptchaReady, setRecaptchaReady] = useState(false);
  const [captchaBlocked, setCaptchaBlocked] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const captchaContainerRef = useRef<HTMLDivElement | null>(null);
  const captchaWidgetIdRef = useRef<number | null>(null);
  const dialogRef = useRef<HTMLDivElement | null>(null);

  // Arm the 5-second open timer once when the component first mounts. The
  // popup is mounted in app/layout.tsx and stays alive across client-side
  // navigation, so this effect fires once per browser session (or once per
  // hard refresh). After dismissal there is no re-arm — the next view of
  // the popup requires a refresh.
  useEffect(() => {
    const t = window.setTimeout(() => setOpen(true), DELAY_MS);
    return () => window.clearTimeout(t);
  }, []);

  useEffect(() => {
    if (!open) return;
    const original = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = original;
      // Locking body scroll (and inerting siblings) while the modal is open
      // leaves framer-motion's cached scroll bounds on the home page hero in
      // a stale state, pinning the hero overlay to the viewport after close.
      // Signal the hero to remount and recover.
      window.dispatchEvent(new CustomEvent(HERO_REMOUNT_EVENT));
    };
  }, [open]);

  // Treat the open popup as a history entry so the browser back button closes
  // it instead of navigating off the page (and, if there's no previous entry,
  // out of the site). UI close paths (X / "No, thank you" / successful submit)
  // set open=false, the cleanup pops our entry, and the result is the same as
  // pressing back: popup gone, page preserved at the user's scroll position.
  useEffect(() => {
    if (!open) return;
    window.history.pushState({ rrGiftCardPopup: true }, "");

    const onPopState = () => {
      setOpen(false);
      setStep("offer");
      setForm(initialForm);
      setCaptchaToken(null);
      setCaptchaBlocked(false);
      setSubmitError(null);
      captchaWidgetIdRef.current = null;
    };
    window.addEventListener("popstate", onPopState);

    return () => {
      window.removeEventListener("popstate", onPopState);
      // If our marker is still on top of the stack, the popup is closing via
      // UI (not popstate). Pop the entry we pushed so it doesn't linger as a
      // dead "forward" target.
      if (
        (window.history.state as { rrGiftCardPopup?: boolean } | null)
          ?.rrGiftCardPopup === true
      ) {
        window.history.back();
      }
    };
  }, [open]);

  const handleClose = () => {
    setOpen(false);
    setStep("offer");
    setForm(initialForm);
    setCaptchaToken(null);
    setCaptchaBlocked(false);
    setSubmitError(null);
    captchaWidgetIdRef.current = null;
  };

  const handleApply = () => setStep("form");

  const update = <K extends keyof FormState>(key: K, value: FormState[K]) =>
    setForm((f) => ({ ...f, [key]: value }));

  const resetCaptcha = () => {
    setCaptchaToken(null);
    if (
      captchaWidgetIdRef.current !== null &&
      typeof window !== "undefined" &&
      window.grecaptcha
    ) {
      window.grecaptcha.reset(captchaWidgetIdRef.current);
    }
  };

  // Render the reCAPTCHA widget when the form step is on screen and the
  // Google API is fully initialized. `grecaptcha.ready()` is the official
  // "render() is now safe to call" callback — it fires immediately if the
  // API is already loaded, otherwise it queues. Without this gate, calling
  // grecaptcha.render() right after the <script> tag's load event throws
  // "render is not a function" because the placeholder global appears before
  // its methods are wired up.
  //
  // The cleanup resets the widget id ref so a fresh container gets a fresh
  // render next time the form opens.
  useEffect(() => {
    if (step !== "form") return;
    if (!recaptchaReady) return;
    if (!captchaContainerRef.current) return;
    if (captchaWidgetIdRef.current !== null) return;
    if (!window.grecaptcha?.ready) return;

    let cancelled = false;
    window.grecaptcha.ready(() => {
      if (cancelled) return;
      if (!captchaContainerRef.current) return;
      if (captchaWidgetIdRef.current !== null) return;
      if (!window.grecaptcha?.render) return;

      // The default ("normal") widget is 304px wide and overflows the form
      // column on viewports narrower than ~380px (iPhone SE etc.). The
      // "compact" widget is 164px and fits everywhere. Choose at render
      // time based on viewport width.
      const compact = window.matchMedia("(max-width: 380px)").matches;

      captchaWidgetIdRef.current = window.grecaptcha.render(
        captchaContainerRef.current,
        {
          sitekey: RECAPTCHA_SITE_KEY,
          callback: (token: string) => setCaptchaToken(token),
          "expired-callback": () => setCaptchaToken(null),
          "error-callback": () => setCaptchaToken(null),
          size: compact ? "compact" : "normal",
        },
      );
    });

    return () => {
      cancelled = true;
      captchaWidgetIdRef.current = null;
    };
  }, [step, recaptchaReady]);

  // Focus trap: keep Tab navigation inside the dialog so focus can't leak to
  // the page behind the modal. The X button (plus form submit / "No, thank
  // you") stays the only way out. Re-runs on step change because the set of
  // focusable elements is different in the offer vs form step.
  useEffect(() => {
    if (!open) return;
    const dialog = dialogRef.current;
    if (!dialog) return;

    const getFocusable = () =>
      Array.from(
        dialog.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), iframe, [tabindex]:not([tabindex="-1"])',
        ),
      ).filter((el) => el.offsetParent !== null);

    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Tab") return;
      const els = getFocusable();
      if (els.length === 0) {
        e.preventDefault();
        return;
      }
      const first = els[0];
      const last = els[els.length - 1];
      const active = document.activeElement as HTMLElement | null;

      if (e.shiftKey) {
        if (active === first || !dialog.contains(active)) {
          e.preventDefault();
          last.focus();
        }
      } else {
        if (active === last || !dialog.contains(active)) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, step]);

  // Move focus into the dialog when it opens so the focus trap has a starting
  // point. We focus the dialog container (tabindex=-1) rather than an input
  // so the user isn't pushed straight into the form on mobile.
  useEffect(() => {
    if (!open) return;
    const t = window.setTimeout(() => {
      dialogRef.current?.focus();
    }, 0);
    return () => window.clearTimeout(t);
  }, [open]);

  // Inert the rest of the page while the modal is open. Without this, the iOS
  // soft-keyboard's "Next" arrow can walk through inputs in DOM order site-
  // wide and jump out of the modal into the page behind. `inert` disables
  // focus, clicks, and keyboard navigation on the marked subtrees, which keeps
  // every exit path going through the X button on every device.
  useEffect(() => {
    if (!open) return;
    const dialog = dialogRef.current;
    if (!dialog) return;
    const siblings = Array.from(document.body.children).filter(
      (el) => !el.contains(dialog),
    );
    siblings.forEach((el) => el.setAttribute("inert", ""));
    return () => {
      siblings.forEach((el) => el.removeAttribute("inert"));
    };
  }, [open]);

  // Fallback path: if the Google reCAPTCHA script doesn't load within 6s of
  // entering the form step (ad-blocker, corporate firewall, network failure),
  // mark the captcha as blocked. The submit button then accepts submissions
  // without a token; the server route accepts the bypass and tags the lead
  // for manual review. Trade-off accepted by R&R: this lowers spam protection
  // in exchange for not stranding blocked legit users.
  useEffect(() => {
    if (step !== "form") return;
    if (recaptchaReady) return;
    const t = window.setTimeout(() => setCaptchaBlocked(true), 6000);
    return () => window.clearTimeout(t);
  }, [step, recaptchaReady]);

  const isValid =
    form.firstName.trim() &&
    form.lastName.trim() &&
    form.phone.trim() &&
    /^\S+@\S+\.\S+$/.test(form.email) &&
    form.consentTransactional &&
    (!!captchaToken || captchaBlocked);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isValid || submitting) return;
    setSubmitting(true);
    setSubmitError(null);

    try {
      const res = await fetch("/api/lead", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          captchaToken,
          captchaBlocked,
          attribution: getAttribution(),
        }),
      });

      if (!res.ok) {
        const body = (await res.json().catch(() => ({}))) as {
          error?: string;
        };
        setSubmitError(
          body.error ??
            "Something went wrong submitting your details. Please try again.",
        );
        // reCAPTCHA tokens are single-use; reset so the user can retry.
        resetCaptcha();
        setSubmitting(false);
        return;
      }

      // Hand the user a confirmation step inside the same modal instead of
      // dropping them straight back to the page. handleClose (X, back button)
      // resets form + captcha when they dismiss, so we keep those values
      // around here in case the user reopens dev tools to retry.
      trackLeadConversion("popup");
      setForm(initialForm);
      resetCaptcha();
      setStep("success");
      setSubmitting(false);
    } catch (err) {
      console.error("[GiftCardPopup] submit failed:", err);
      setSubmitError(
        "We could not reach the server. Check your connection and try again.",
      );
      resetCaptcha();
      setSubmitting(false);
    }
  };

  if (!open) return null;

  return (
    <div
      ref={dialogRef}
      role="dialog"
      aria-modal="true"
      aria-label="New patient $50 off offer"
      tabIndex={-1}
      className="fixed inset-0 z-[100] flex items-center justify-center p-3 sm:p-6 focus:outline-none"
    >
      {/* Backdrop — non-interactive; the X button is the only way to dismiss */}
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-[#3D3530]/65 backdrop-blur-sm"
      />

      {/* Modal shell — non-scrolling wrapper so the close button stays anchored.
          Uses dvh (dynamic viewport height) so the modal recomputes correctly
          when the iOS soft keyboard opens; vh stays as a fallback. */}
      <div
        className="relative z-10 w-full max-w-[920px] max-h-[94vh] max-h-[94dvh] rounded-2xl bg-[#FDFBF7] shadow-2xl"
        style={{ fontFamily: "var(--font-jost)" }}
      >
        {/* Close button — sibling of the scrolling region, never scrolls out of view */}
        <button
          type="button"
          onClick={handleClose}
          aria-label="Close"
          className="absolute right-3 top-3 z-30 grid h-9 w-9 cursor-pointer place-items-center rounded-full border border-[#3D3530]/12 bg-white text-[#3D3530] shadow-sm transition-colors hover:bg-[#3D3530] hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#B08D57] sm:right-4 sm:top-4"
        >
          <X className="h-4 w-4" strokeWidth={2.25} />
        </button>

        {/* Scrollable content region — overflow-x-hidden is a defensive clamp
            in case any third-party content (e.g. reCAPTCHA iframe) tries to
            push out horizontally on very narrow viewports. */}
        <div
          data-lenis-prevent
          className="max-h-[94vh] max-h-[94dvh] overflow-y-auto overflow-x-hidden overscroll-contain rounded-2xl"
        >
          {/* Two-column layout (desktop) / stacked (mobile) */}
          <div className="grid grid-cols-1 md:grid-cols-[1.35fr_1fr]">
            {/* ===== CONTENT COLUMN (step-dependent) ===== */}
            {step === "success" ? (
              <div className="order-2 flex flex-col px-6 py-10 sm:px-12 sm:py-14 md:order-1 md:justify-center">
                <p className="text-[10.5px] tracking-[0.42em] uppercase text-[#B08D57]">
                  Confirmed
                </p>

                <h2
                  className="mt-4 text-[40px] leading-[1.05] text-[#3D3530] sm:text-[54px]"
                  style={{
                    fontFamily: "var(--font-cormorant)",
                    fontWeight: 500,
                  }}
                >
                  <span aria-hidden="true" className="mr-2 inline-block">
                    {"\u{1F60A}"}
                  </span>
                  <span className="italic" style={{ fontWeight: 400 }}>
                    Thank you.
                  </span>
                </h2>

                <p className="mt-5 max-w-md text-[14px] leading-relaxed text-[#3D3530]/75">
                  We&apos;ve received your information and a member of our team
                  will reach out shortly with the details.
                </p>

                <button
                  type="button"
                  onClick={handleClose}
                  className="mt-7 inline-flex w-full items-center justify-center rounded-full border border-[#B08D57] bg-[#B08D57] py-3.5 text-[12px] tracking-[0.24em] uppercase text-[#FDFBF7] transition-colors hover:bg-[#3D3530] hover:border-[#3D3530] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#B08D57] sm:w-auto sm:self-start sm:px-12"
                >
                  Close
                </button>

                <p className="mt-8 text-[12px] italic text-[#3D3530]/65">
                  Questions in the meantime? Call us at{" "}
                  <a
                    href="tel:+14693970434"
                    className="not-italic font-medium tracking-[0.06em] text-[#3D3530] hover:text-[#B08D57]"
                  >
                    (469) 397-0434
                  </a>
                </p>
              </div>
            ) : step === "offer" ? (
              <div className="order-2 flex flex-col px-6 py-10 sm:px-12 sm:py-14 md:order-1 md:justify-center">
                <p className="text-[10.5px] tracking-[0.42em] uppercase text-[#B08D57]">
                  New Patient Offer
                </p>

                <h2
                  aria-label="$50 off your first visit"
                  className="mt-4 text-[44px] leading-[1.05] text-[#3D3530] sm:text-[58px]"
                  style={{
                    fontFamily: "var(--font-cormorant)",
                    fontWeight: 500,
                  }}
                >
                  <span className="relative inline-block">
                    $50 off
                    <span
                      aria-hidden="true"
                      className="absolute left-0 right-0 -bottom-0.5 h-[2px] bg-[#3D3530]"
                    />
                  </span>
                  <br />
                  <span className="italic" style={{ fontWeight: 400 }}>
                    your first visit
                  </span>
                </h2>

                <p className="mt-5 max-w-md text-[14px] leading-relaxed text-[#3D3530]/75">
                  Meet with Dr. Robledo, walk through your concerns, and leave
                  with a plan that makes sense for you.
                </p>

                <button
                  type="button"
                  onClick={handleApply}
                  className="mt-7 inline-flex w-full items-center justify-center rounded-full border border-[#B08D57] bg-[#B08D57] py-3.5 text-[12px] tracking-[0.24em] uppercase text-[#FDFBF7] transition-colors hover:bg-[#3D3530] hover:border-[#3D3530] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#B08D57] sm:w-auto sm:self-start sm:px-12"
                >
                  Claim Here
                </button>

                <p className="mt-8 text-[12px] italic text-[#3D3530]/65">
                  or you can call us directly at{" "}
                  <a
                    href="tel:+14693970434"
                    className="not-italic font-medium tracking-[0.06em] text-[#3D3530] hover:text-[#B08D57]"
                  >
                    (469) 397-0434
                  </a>
                </p>
              </div>
            ) : (
              <div className="order-2 flex flex-col bg-[#3D3530] px-6 py-10 text-[#FDFBF7] sm:px-12 sm:py-14 md:order-1">
                <div className="text-center">
                  <p className="text-[10.5px] tracking-[0.42em] uppercase text-[#B08D57]">
                    Exclusive Offer
                  </p>

                  <h2
                    className="mt-4 text-[32px] leading-[1.05] text-[#FDFBF7] sm:text-[42px]"
                    style={{
                      fontFamily: "var(--font-cormorant)",
                      fontWeight: 400,
                    }}
                  >
                    $50 Off Your<br />First Appointment
                  </h2>

                  <p className="mx-auto mt-5 max-w-md text-[13px] leading-relaxed text-[#FDFBF7]/85">
                    Experience $50 off your first appointment at Rejuvenate
                    &amp; Refine when you book through our site. Fill out the
                    form below to get started.
                  </p>

                  <p className="mx-auto mt-3 max-w-md text-[11px] leading-relaxed text-[#FDFBF7]/55">
                    First-time visitors only. Cannot be combined with other
                    offers.
                  </p>
                </div>

                <form onSubmit={handleSubmit} className="mt-7 space-y-3">
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <DarkField
                      placeholder="First Name*"
                      value={form.firstName}
                      onChange={(v) => update("firstName", v)}
                      autoComplete="given-name"
                      required
                    />
                    <DarkField
                      placeholder="Last Name*"
                      value={form.lastName}
                      onChange={(v) => update("lastName", v)}
                      autoComplete="family-name"
                      required
                    />
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <DarkField
                      placeholder="Phone Number*"
                      type="tel"
                      value={form.phone}
                      onChange={(v) => update("phone", v)}
                      autoComplete="tel"
                      required
                    />
                    <DarkField
                      placeholder="Email Address*"
                      type="email"
                      value={form.email}
                      onChange={(v) => update("email", v)}
                      autoComplete="email"
                      required
                    />
                  </div>

                  <label className="flex items-start gap-3 pt-2 text-[11px] leading-snug text-[#FDFBF7]/80">
                    <input
                      type="checkbox"
                      checked={form.consentTransactional}
                      onChange={(e) =>
                        update("consentTransactional", e.target.checked)
                      }
                      required
                      className="mt-[3px] h-3.5 w-3.5 cursor-pointer accent-[#B08D57]"
                    />
                    <span>
                      I consent to receive non-marketing text messages from
                      Rejuvenate &amp; Refine about appointment reminders,
                      follow ups, confirmations, etc. Message frequency varies.
                      Message and data rates may apply. Reply STOP to opt out.
                    </span>
                  </label>

                  <label className="flex items-start gap-3 text-[11px] leading-snug text-[#FDFBF7]/80">
                    <input
                      type="checkbox"
                      checked={form.consentMarketing}
                      onChange={(e) =>
                        update("consentMarketing", e.target.checked)
                      }
                      className="mt-[3px] h-3.5 w-3.5 cursor-pointer accent-[#B08D57]"
                    />
                    <span>
                      I consent to receive marketing text messages from
                      Rejuvenate &amp; Refine at the number provided. Message
                      frequency varies. Message and data rates may apply. Reply
                      STOP to opt out.
                    </span>
                  </label>

                  {/* Real reCAPTCHA v2 widget. Script loads once; the useEffect
                      above calls grecaptcha.render() into this container. */}
                  <Script
                    src="https://www.google.com/recaptcha/api.js?render=explicit"
                    strategy="afterInteractive"
                    onReady={() => setRecaptchaReady(true)}
                    onLoad={() => setRecaptchaReady(true)}
                  />
                  <div ref={captchaContainerRef} className="mt-3" />

                  {captchaBlocked && !captchaToken && (
                    <p className="mt-2 text-[11px] italic leading-snug text-[#FDFBF7]/55">
                      Having trouble loading the security check. You can still
                      submit your details below.
                    </p>
                  )}

                  {submitError && (
                    <p
                      role="alert"
                      className="mt-3 text-[12px] leading-snug text-[#F5C8A0]"
                    >
                      {submitError}
                    </p>
                  )}

                  <button
                    type="submit"
                    disabled={!isValid || submitting}
                    className="mt-4 inline-flex w-full items-center justify-center rounded-sm bg-[#B08D57] py-4 text-[13px] tracking-[0.18em] text-[#FDFBF7] transition-colors hover:bg-[#9b7848] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#B08D57] disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:bg-[#B08D57]"
                  >
                    {submitting ? "Sending..." : "Claim Offer Now!"}
                  </button>

                  <button
                    type="button"
                    onClick={handleClose}
                    disabled={submitting}
                    className="mt-3 block w-full text-center text-[11px] tracking-[0.28em] uppercase text-[#FDFBF7]/75 transition-colors hover:text-[#FDFBF7] disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    No, Thank You
                  </button>
                </form>

                <p className="mt-7 text-center text-[10px] text-[#FDFBF7]/55">
                  Read our{" "}
                  <a
                    href="/privacy-policy"
                    className="italic underline hover:text-[#B08D57]"
                  >
                    Privacy Policy
                  </a>
                  .
                </p>
              </div>
            )}

            {/* ===== PHOTO COLUMN ===== */}
            <div className="order-1 relative md:order-2">
              <div className="relative h-56 w-full overflow-hidden rounded-t-2xl sm:h-72 md:h-full md:rounded-l-none md:rounded-r-2xl">
                <img
                  src="/images/spaceDR.webp"
                  alt="Dr. Rosemarie Robledo reviewing a patient's treatment plan during a consultation at Rejuvenate &amp; Refine"
                  className="h-full w-full object-cover object-[35%_45%]"
                  loading="eager"
                  decoding="async"
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 hidden md:block"
                  style={{
                    background:
                      "linear-gradient(to right, rgba(253,251,247,0.18) 0%, rgba(253,251,247,0) 18%)",
                  }}
                />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/* --------------------- helpers --------------------- */

type DarkFieldProps = {
  placeholder: string;
  value: string;
  onChange: (v: string) => void;
  type?: string;
  required?: boolean;
  autoComplete?: string;
};

function DarkField({
  placeholder,
  value,
  onChange,
  type = "text",
  required,
  autoComplete,
}: DarkFieldProps) {
  return (
    <input
      type={type}
      placeholder={placeholder}
      value={value}
      required={required}
      autoComplete={autoComplete}
      onChange={(e) => onChange(e.target.value)}
      aria-label={placeholder.replace(/\*$/, "")}
      className="w-full rounded-sm border border-[#FDFBF7]/15 bg-[#FDFBF7] px-3.5 py-3 text-[13px] text-[#3D3530] placeholder:text-[#B08D57]/85 outline-none transition focus:border-[#B08D57] focus:ring-2 focus:ring-[#B08D57]/30"
    />
  );
}
